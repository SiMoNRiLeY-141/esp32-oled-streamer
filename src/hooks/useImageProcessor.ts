import { useState, useRef, useCallback, useEffect } from 'react';

export interface CropState {
  zoomLevel: number;
  centerX: number;
  centerY: number;
  rWidthMax: number;
  rHeightMax: number;
}

export function useImageProcessor(
  videoRef: React.RefObject<HTMLVideoElement | null>,
  canvasRef: React.RefObject<HTMLCanvasElement | null>,
  sendWebSocketData: (data: Uint8Array) => boolean
) {
  const [renderMode, setRenderMode] = useState<'threshold' | 'dither' | 'adaptive'>('threshold');
  const [threshold, setThreshold] = useState<number>(120);
  const [sharpenStrength, setSharpenStrength] = useState<number>(0);
  const [contrast, setContrast] = useState<number>(1.0);
  const [adaptiveWindow, setAdaptiveWindow] = useState<number>(12);
  const [adaptiveSensitivity, setAdaptiveSensitivity] = useState<number>(10);
  const [invertColors, setInvertColors] = useState<boolean>(false);
  const [rotation, setRotation] = useState<0 | 90 | 180 | 270>(0);

  const [crop, setCrop] = useState<CropState>({
    zoomLevel: 1.0,
    centerX: 0.5,
    centerY: 0.5,
    rWidthMax: 1.0,
    rHeightMax: 1.0,
  });

  // Grayscale static float array buffers to avoid GC overhead
  const grayBufferRef = useRef(new Float32Array(128 * 64));
  const tempGrayBufferRef = useRef(new Float32Array(128 * 64));
  const integralBufferRef = useRef(new Int32Array(128 * 64));
  const outputBufferRef = useRef(new Uint8Array(128 * 64));
  const lastFrameBufferRef = useRef(new Uint8Array(1024));

  const calculateCropBoxBase = useCallback(() => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    const videoAspect = video.videoWidth / video.videoHeight;
    const targetAspect = 2.0; // 128 / 64 = 2.0
    let rWidthMax = 1.0;
    let rHeightMax = 1.0;

    if (videoAspect > targetAspect) {
      rWidthMax = targetAspect / videoAspect;
    } else {
      rHeightMax = videoAspect / targetAspect;
    }

    setCrop({
      zoomLevel: 1.0,
      centerX: 0.5,
      centerY: 0.5,
      rWidthMax,
      rHeightMax,
    });
  }, [videoRef]);

  const updateZoom = useCallback((zoom: number) => {
    setCrop((prev) => {
      const halfW = prev.rWidthMax / 2 / zoom;
      const halfH = prev.rHeightMax / 2 / zoom;
      const centerX = Math.max(halfW, Math.min(1.0 - halfW, prev.centerX));
      const centerY = Math.max(halfH, Math.min(1.0 - halfH, prev.centerY));
      return {
        ...prev,
        zoomLevel: zoom,
        centerX,
        centerY,
      };
    });
  }, []);

  const updatePan = useCallback((dx: number, dy: number, displayWidth: number, displayHeight: number) => {
    setCrop((prev) => {
      const halfW = prev.rWidthMax / 2 / prev.zoomLevel;
      const halfH = prev.rHeightMax / 2 / prev.zoomLevel;
      
      // Moving the crop box center (so dragging right moves crop box right, panning image opposite)
      let centerX = prev.centerX + dx / displayWidth;
      let centerY = prev.centerY + dy / displayHeight;

      centerX = Math.max(halfW, Math.min(1.0 - halfW, centerX));
      centerY = Math.max(halfH, Math.min(1.0 - halfH, centerY));

      return {
        ...prev,
        centerX,
        centerY,
      };
    });
  }, []);

  const resetZoomPan = useCallback(() => {
    setCrop((prev) => ({
      ...prev,
      zoomLevel: 1.0,
      centerX: 0.5,
      centerY: 0.5,
    }));
  }, []);

  const processFrame = useCallback((broadcast: boolean) => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || !video.videoWidth || !video.videoHeight) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const { zoomLevel, centerX, centerY, rWidthMax, rHeightMax } = crop;

    const halfW = rWidthMax / 2 / zoomLevel;
    const halfH = rHeightMax / 2 / zoomLevel;
    const sx = (centerX - halfW) * video.videoWidth;
    const sy = (centerY - halfH) * video.videoHeight;
    const sw = 2 * halfW * video.videoWidth;
    const sh = 2 * halfH * video.videoHeight;

    // Draw cropped video region scaled to exactly 128x64 (with rotation if set)
    ctx.clearRect(0, 0, 128, 64);
    if (rotation !== 0) {
      ctx.save();
      ctx.translate(64, 32);
      ctx.rotate((rotation * Math.PI) / 180);
      if (rotation === 90 || rotation === 270) {
        ctx.drawImage(video, sx, sy, sw, sh, -32, -64, 64, 128);
      } else {
        ctx.drawImage(video, sx, sy, sw, sh, -64, -32, 128, 64);
      }
      ctx.restore();
    } else {
      ctx.drawImage(video, sx, sy, sw, sh, 0, 0, 128, 64);
    }

    const imgData = ctx.getImageData(0, 0, 128, 64);
    const data = imgData.data;
    const width = 128;
    const height = 64;

    const grayBuffer = grayBufferRef.current;
    const tempGrayBuffer = tempGrayBufferRef.current;
    const integralBuffer = integralBufferRef.current;
    const outputBuffer = outputBufferRef.current;

    // 1. Extract grayscale values
    for (let i = 0; i < width * height; i++) {
      const r = data[i * 4];
      const g = data[i * 4 + 1];
      const b = data[i * 4 + 2];
      grayBuffer[i] = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    }

    // 2. Apply Contrast Booster
    if (contrast !== 1.0) {
      for (let i = 0; i < width * height; i++) {
        const val = (grayBuffer[i] - 128) * contrast + 128;
        grayBuffer[i] = Math.max(0, Math.min(255, val));
      }
    }

    // 3. Apply Sharpen Filter
    if (sharpenStrength > 0) {
      tempGrayBuffer.set(grayBuffer);
      for (let y = 0; y < height; y++) {
        const yOffset = y * width;
        for (let x = 0; x < width; x++) {
          const idx = yOffset + x;
          if (x === 0 || x === width - 1 || y === 0 || y === height - 1) {
            continue;
          }
          const center = tempGrayBuffer[idx];
          const top = tempGrayBuffer[idx - width];
          const bottom = tempGrayBuffer[idx + width];
          const left = tempGrayBuffer[idx - 1];
          const right = tempGrayBuffer[idx + 1];

          const val = center + sharpenStrength * (4 * center - top - bottom - left - right);
          grayBuffer[idx] = Math.max(0, Math.min(255, val));
        }
      }
    }

    // 4. Binarization and PACK binary buffer
    const buffer = new Uint8Array(1024);

    if (renderMode === 'dither') {
      // Floyd-Steinberg error diffusion
      for (let y = 0; y < height; y++) {
        const rowOffset = y * width;
        for (let x = 0; x < width; x++) {
          const idx = rowOffset + x;
          const oldVal = grayBuffer[idx];
          const newVal = oldVal > threshold ? 255 : 0;
          grayBuffer[idx] = newVal;

          const err = oldVal - newVal;

          if (x + 1 < width) {
            grayBuffer[idx + 1] += err * 7 / 16;
          }
          if (y + 1 < height) {
            const nextRowOffset = rowOffset + width;
            if (x - 1 >= 0) {
              grayBuffer[nextRowOffset + x - 1] += err * 3 / 16;
            }
            grayBuffer[nextRowOffset + x] += err * 5 / 16;
            if (x + 1 < width) {
              grayBuffer[nextRowOffset + x + 1] += err * 1 / 16;
            }
          }
        }
      }

      // Map back to canvas & fill buffer
      for (let i = 0; i < width * height; i++) {
        let val = grayBuffer[i] > 127 ? 255 : 0;
        if (invertColors) {
          val = 255 - val;
        }
        data[i * 4] = val;
        data[i * 4 + 1] = val;
        data[i * 4 + 2] = val;

        const byteIndex = Math.floor(i / 8);
        const bitIndex = 7 - (i % 8);
        if (val === 255) {
          buffer[byteIndex] |= 1 << bitIndex;
        }
      }
    } else if (renderMode === 'adaptive') {
      // Bradley-Roth Local Adaptive Thresholding
      for (let y = 0; y < height; y++) {
        let sum = 0;
        const rowOffset = y * width;
        for (let x = 0; x < width; x++) {
          const idx = rowOffset + x;
          sum += grayBuffer[idx];
          if (y === 0) {
            integralBuffer[idx] = sum;
          } else {
            integralBuffer[idx] = integralBuffer[idx - width] + sum;
          }
        }
      }

      const halfS = Math.floor(adaptiveWindow / 2);
      const sensitivity = adaptiveSensitivity / 100.0;

      for (let y = 0; y < height; y++) {
        const rowOffset = y * width;
        for (let x = 0; x < width; x++) {
          const idx = rowOffset + x;

          const x1 = Math.max(0, x - halfS);
          const x2 = Math.min(width - 1, x + halfS);
          const y1 = Math.max(0, y - halfS);
          const y2 = Math.min(height - 1, y + halfS);

          const count = (x2 - x1 + 1) * (y2 - y1 + 1);

          let sum = integralBuffer[y2 * width + x2];
          if (x1 > 0) {
            sum -= integralBuffer[y2 * width + (x1 - 1)];
          }
          if (y1 > 0) {
            sum -= integralBuffer[(y1 - 1) * width + x2];
          }
          if (x1 > 0 && y1 > 0) {
            sum += integralBuffer[(y1 - 1) * width + (x1 - 1)];
          }

          const average = sum / count;

          if (grayBuffer[idx] >= average * (1.0 - sensitivity)) {
            outputBuffer[idx] = 255;
          } else {
            outputBuffer[idx] = 0;
          }
        }
      }

      // Map back to canvas & fill buffer
      for (let i = 0; i < width * height; i++) {
        let val = outputBuffer[i];
        if (invertColors) {
          val = 255 - val;
        }
        data[i * 4] = val;
        data[i * 4 + 1] = val;
        data[i * 4 + 2] = val;

        const byteIndex = Math.floor(i / 8);
        const bitIndex = 7 - (i % 8);
        if (val === 255) {
          buffer[byteIndex] |= 1 << bitIndex;
        }
      }
    } else {
      // Simple thresholding mode
      for (let i = 0; i < width * height; i++) {
        let val = grayBuffer[i] > threshold ? 255 : 0;
        if (invertColors) {
          val = 255 - val;
        }
        data[i * 4] = val;
        data[i * 4 + 1] = val;
        data[i * 4 + 2] = val;

        const byteIndex = Math.floor(i / 8);
        const bitIndex = 7 - (i % 8);
        if (val === 255) {
          buffer[byteIndex] |= 1 << bitIndex;
        }
      }
    }

    ctx.putImageData(imgData, 0, 0);

    if (broadcast) {
      sendWebSocketData(buffer);
    }
    lastFrameBufferRef.current.set(buffer);
  }, [crop, renderMode, threshold, sharpenStrength, contrast, adaptiveWindow, adaptiveSensitivity, invertColors, rotation, videoRef, canvasRef, sendWebSocketData]);

  // Redraw the frame whenever any render parameters change
  useEffect(() => {
    processFrame(false);
  }, [threshold, renderMode, sharpenStrength, contrast, adaptiveWindow, adaptiveSensitivity, invertColors, rotation, crop, processFrame]);

  const getCArrayCode = useCallback((filename: string = 'frame_data') => {
    const data = lastFrameBufferRef.current;
    let hexString = `// Generated monochrome frame for 128x64 SSD1306 OLED\n`;
    hexString += `// Format: Horizontal-byte binary (1024 bytes)\n`;
    hexString += `const unsigned char PROGMEM ${filename.replace(/[^a-zA-Z0-9]/g, '_')}_bits[] = {\n  `;
    
    for (let i = 0; i < data.length; i++) {
      const hex = data[i].toString(16).toUpperCase().padStart(2, '0');
      hexString += `0x${hex}`;
      if (i < data.length - 1) {
        hexString += (i + 1) % 12 === 0 ? ',\n  ' : ', ';
      }
    }
    hexString += `\n};\n`;
    return hexString;
  }, []);

  return {
    renderMode,
    setRenderMode,
    threshold,
    setThreshold,
    sharpenStrength,
    setSharpenStrength,
    contrast,
    setContrast,
    adaptiveWindow,
    setAdaptiveWindow,
    adaptiveSensitivity,
    setAdaptiveSensitivity,
    invertColors,
    setInvertColors,
    rotation,
    setRotation,
    crop,
    updateZoom,
    updatePan,
    resetZoomPan,
    calculateCropBoxBase,
    processFrame,
    getCArrayCode,
  };
}
