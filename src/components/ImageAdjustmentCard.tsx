
interface ImageAdjustmentCardProps {
  renderMode: 'threshold' | 'dither' | 'adaptive';
  setRenderMode: (mode: 'threshold' | 'dither' | 'adaptive') => void;
  threshold: number;
  setThreshold: (val: number) => void;
  sharpenStrength: number;
  setSharpenStrength: (val: number) => void;
  contrast: number;
  setContrast: (val: number) => void;
  adaptiveWindow: number;
  setAdaptiveWindow: (val: number) => void;
  adaptiveSensitivity: number;
  setAdaptiveSensitivity: (val: number) => void;
  targetFPS: number;
  setTargetFPS: (val: number) => void;
  invertColors: boolean;
  setInvertColors: (val: boolean) => void;
  rotation: 0 | 90 | 180 | 270;
  setRotation: (val: 0 | 90 | 180 | 270) => void;
}

export function ImageAdjustmentCard({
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
  targetFPS,
  setTargetFPS,
  invertColors,
  setInvertColors,
  rotation,
  setRotation,
}: ImageAdjustmentCardProps) {
  return (
    <div className="control-pane-content">
      <div className="form-group">
        <label htmlFor="renderMode">
          <span>Render Mode</span>
          <span className="tooltip-container">
            <span className="tooltip-icon">?</span>
            <span className="tooltip-text">Algorithm used to convert color video frames into 1-bit monochrome states (black/white) required by the SSD1306 display.</span>
          </span>
        </label>
        <select
          id="renderMode"
          value={renderMode}
          onChange={(e) => setRenderMode(e.target.value as 'threshold' | 'dither' | 'adaptive')}
        >
          <option value="adaptive">Adaptive Thresholding (Text / Detail)</option>
          <option value="dither">Floyd-Steinberg Dither (High Quality)</option>
          <option value="threshold">Simple Thresholding</option>
        </select>
      </div>

      <div id="globalThresholdGroup" className={`form-group ${renderMode === 'adaptive' ? 'hidden-group' : ''}`}>
        <label htmlFor="threshold">
          <span className="label-title-group">
            <span>Brightness Threshold</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Luminance cutoff boundary (0-255). Values above this threshold become white pixels, and values below become black.</span>
            </span>
          </span>
          <span className="label-val" id="thresholdVal">{threshold}</span>
        </label>
        <div className="slider-container">
          <input
            type="range"
            id="threshold"
            min="0"
            max="255"
            value={threshold}
            onChange={(e) => setThreshold(parseInt(e.target.value))}
            aria-label="Brightness Threshold"
          />
        </div>
      </div>

      <div id="adaptiveThresholdGroup" className={`form-group ${renderMode !== 'adaptive' ? 'hidden-group' : ''}`}>
        <div className="form-group">
          <label htmlFor="adaptiveWindow">
            <span className="label-title-group">
              <span>Local Window Size</span>
              <span className="tooltip-container">
                <span className="tooltip-icon">?</span>
                <span className="tooltip-text">Luminance average region size in pixels. Smaller values retain fine high-contrast edges; larger values smooth out background noise.</span>
              </span>
            </span>
            <span className="label-val" id="adaptiveWindowVal">{adaptiveWindow}px</span>
          </label>
          <div className="slider-container">
            <input
              type="range"
              id="adaptiveWindow"
              min="4"
              max="32"
              step="2"
              value={adaptiveWindow}
              onChange={(e) => setAdaptiveWindow(parseInt(e.target.value))}
              aria-label="Local Window Size"
            />
          </div>
        </div>
        <div className="form-group">
          <label htmlFor="adaptiveSensitivity">
            <span className="label-title-group">
              <span>Sensitivity Offset</span>
              <span className="tooltip-container">
                <span className="tooltip-icon">?</span>
                <span className="tooltip-text">Threshold percentage offset from the local average. Higher values filter out faint shadows; lower values capture subtle grays.</span>
              </span>
            </span>
            <span className="label-val" id="adaptiveSensitivityVal">{adaptiveSensitivity}%</span>
          </label>
          <div className="slider-container">
            <input
              type="range"
              id="adaptiveSensitivity"
              min="0"
              max="30"
              step="1"
              value={adaptiveSensitivity}
              onChange={(e) => setAdaptiveSensitivity(parseInt(e.target.value))}
              aria-label="Sensitivity Offset"
            />
          </div>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="sharpenSelect">
          <span className="label-title-group">
            <span>Sharpen Filter</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Enhances fine lines and details using a high-pass kernel matrix, helpful for keeping text readable.</span>
            </span>
          </span>
          <span className="label-val" id="sharpenVal">
            {sharpenStrength === 0 ? 'Off' : `${sharpenStrength.toFixed(1)}x`}
          </span>
        </label>
        <div className="slider-container">
          <input
            type="range"
            id="sharpenSelect"
            min="0"
            max="2"
            step="0.2"
            value={sharpenStrength}
            onChange={(e) => setSharpenStrength(parseFloat(e.target.value))}
            aria-label="Sharpen Filter"
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="contrastSelect">
          <span className="label-title-group">
            <span>Contrast Booster</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Stretches dark and light colors away from gray, helping the binarizer produce distinct boundaries.</span>
            </span>
          </span>
          <span className="label-val" id="contrastVal">{contrast.toFixed(1)}x</span>
        </label>
        <div className="slider-container">
          <input
            type="range"
            id="contrastSelect"
            min="1"
            max="3"
            step="0.1"
            value={contrast}
            onChange={(e) => setContrast(parseFloat(e.target.value))}
            aria-label="Contrast Booster"
          />
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="fpsSelect">
          <span>Target FPS</span>
          <span className="tooltip-container">
            <span className="tooltip-icon">?</span>
            <span className="tooltip-text">Limits frames sent per second to the ESP32 to prevent network congestion or stuttering over wireless.</span>
          </span>
        </label>
        <select
          id="fpsSelect"
          value={targetFPS}
          onChange={(e) => setTargetFPS(parseInt(e.target.value))}
        >
          <option value="5">5 FPS (Slow Connection)</option>
          <option value="10">10 FPS</option>
          <option value="15">15 FPS (Default)</option>
          <option value="20">20 FPS</option>
          <option value="25">25 FPS</option>
          <option value="30">30 FPS (Smooth)</option>
        </select>
      </div>

      <div className="form-group checkbox-group">
        <label htmlFor="invertColors" className="checkbox-label">
          <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <span>Invert Colors (B/W)</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Inverts individual bit states (0 becomes 1, 1 becomes 0), turning black pixels white and white pixels black.</span>
            </span>
          </span>
          <input
            type="checkbox"
            id="invertColors"
            checked={invertColors}
            onChange={(e) => setInvertColors(e.target.checked)}
          />
        </label>
      </div>

      <div className="form-group">
        <label htmlFor="rotationSelect">
          <span>Screen Rotation</span>
          <span className="tooltip-container">
            <span className="tooltip-icon">?</span>
            <span className="tooltip-text">Rotates the image grid inside the frame buffer. Useful if your OLED display is mounted sideways or upside down.</span>
          </span>
        </label>
        <select
          id="rotationSelect"
          value={rotation}
          onChange={(e) => setRotation(parseInt(e.target.value) as 0 | 90 | 180 | 270)}
        >
          <option value="0">0° (Default)</option>
          <option value="90">90° Clockwise</option>
          <option value="180">180° Flip</option>
          <option value="270">270° Counter-Clockwise</option>
        </select>
      </div>
    </div>
  );
}
