import { useState, useRef, useEffect } from 'react';
import type { CropState } from '../hooks/useImageProcessor';

interface SourceMonitorProps {
  videoRef: React.RefObject<HTMLVideoElement | null>;
  videoSrc: string | null;
  crop: CropState;
  updatePan: (dx: number, dy: number, displayWidth: number, displayHeight: number) => void;
  onMetadataLoaded: () => void;
  playbackRate: number;
  setPlaybackRate: (rate: number) => void;
  isPlaying: boolean;
  setIsPlaying: (playing: boolean) => void;
}

export function SourceMonitor({
  videoRef,
  videoSrc,
  crop,
  updatePan,
  onMetadataLoaded,
  playbackRate,
  setPlaybackRate,
  isPlaying,
  setIsPlaying,
}: SourceMonitorProps) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number | null>(null);
  const dragStartRef = useRef({ x: 0, y: 0 });



  // Update duration and aspect ratio when metadata loads
  const handleLoadedMetadata = () => {
    const video = videoRef.current;
    if (video) {
      setDuration(video.duration);
      if (video.videoWidth && video.videoHeight) {
        setAspectRatio(video.videoWidth / video.videoHeight);
      }
      onMetadataLoaded();
    }
  };

  const handleTimeUpdate = () => {
    const video = videoRef.current;
    if (video) {
      setCurrentTime(video.currentTime);
    }
  };

  const handleVideoEnded = () => {
    setIsPlaying(false);
  };

  const handlePlayPause = () => {
    const video = videoRef.current;
    if (!video || !videoSrc) return;

    if (video.paused || video.ended) {
      video.play().then(() => setIsPlaying(true)).catch(console.error);
    } else {
      video.pause();
      setIsPlaying(false);
    }
  };

  const handleSeek = (val: number) => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = val;
      setCurrentTime(val);
    }
  };

  const handleSkip = (amount: number) => {
    const video = videoRef.current;
    if (video) {
      video.currentTime = Math.max(0, Math.min(video.duration, video.currentTime + amount));
    }
  };

  const handleSpeedChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const rate = parseFloat(e.target.value);
    setPlaybackRate(rate);
    const video = videoRef.current;
    if (video) {
      video.playbackRate = rate;
    }
  };

  // Dragging event tracking
  const handleDragStart = (e: React.MouseEvent<HTMLDivElement> | React.TouchEvent<HTMLDivElement>) => {
    if (!videoSrc) return;
    setIsDragging(true);

    const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
    const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;
    
    dragStartRef.current = { x: clientX, y: clientY };
    
    if (e.cancelable) {
      e.preventDefault();
    }
  };

  useEffect(() => {
    if (!isDragging) return;

    const handleDragMove = (e: MouseEvent | TouchEvent) => {
      if (e.cancelable) {
        e.preventDefault();
      }

      const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX;
      const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY;

      const video = videoRef.current;
      if (!video) return;

      const rect = video.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;

      const dx = clientX - dragStartRef.current.x;
      const dy = clientY - dragStartRef.current.y;

      // Panning matches the cursor: dragging right moves the crop box right, so +dx
      updatePan(dx, dy, rect.width, rect.height);
      dragStartRef.current = { x: clientX, y: clientY };
    };

    const handleDragEnd = () => {
      setIsDragging(false);
    };

    window.addEventListener('mousemove', handleDragMove);
    window.addEventListener('mouseup', handleDragEnd);
    window.addEventListener('touchmove', handleDragMove, { passive: false });
    window.addEventListener('touchend', handleDragEnd);

    return () => {
      window.removeEventListener('mousemove', handleDragMove);
      window.removeEventListener('mouseup', handleDragEnd);
      window.removeEventListener('touchmove', handleDragMove);
      window.removeEventListener('touchend', handleDragEnd);
    };
  }, [isDragging, updatePan, videoRef]);

  const formatTime = (secs: number) => {
    if (isNaN(secs)) return '00:00';
    const m = Math.floor(secs / 60);
    const s = Math.floor(secs % 60);
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  // Crop box overlay style calculation
  const getCropBoxStyle = (): React.CSSProperties => {
    const { zoomLevel, centerX, centerY, rWidthMax, rHeightMax } = crop;
    const halfW = rWidthMax / 2 / zoomLevel;
    const halfH = rHeightMax / 2 / zoomLevel;

    const left = (centerX - halfW) * 100;
    const top = (centerY - halfH) * 100;
    const width = 2 * halfW * 100;
    const height = 2 * halfH * 100;

    return {
      left: `${left}%`,
      top: `${top}%`,
      width: `${width}%`,
      height: `${height}%`,
      display: videoSrc ? 'block' : 'none',
    };
  };

  const getViewportStyle = (): React.CSSProperties => {
    if (videoSrc && aspectRatio) {
      return { aspectRatio: String(aspectRatio) };
    }
    return {};
  };

  return (
    <div className="monitor-card">
      <div className="card-title">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 20.25h12A2.25 2.25 0 0 0 20.25 18V6A2.25 2.25 0 0 0 18 3.75H6A2.25 2.25 0 0 0 3.75 6v12A2.25 2.25 0 0 0 6 20.25Z" />
        </svg>
        Source Monitor (Drag to Pan)
      </div>

      <div
        ref={viewportRef}
        className="video-viewport"
        style={getViewportStyle()}
        onMouseDown={handleDragStart}
        onTouchStart={handleDragStart}
      >
        {!videoSrc && (
          <div className="video-viewport-placeholder">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
            </svg>
            <span>Upload a video to begin</span>
          </div>
        )}
        <video
          ref={videoRef}
          src={videoSrc || undefined}
          style={{ display: videoSrc ? 'block' : 'none' }}
          onLoadedMetadata={handleLoadedMetadata}
          onTimeUpdate={handleTimeUpdate}
          onEnded={handleVideoEnded}
        />
        <div className="crop-box" style={getCropBoxStyle()} />
      </div>

      <div className="playback-controls">
        <div className="progress-bar-container">
          <span className="progress-time">{formatTime(currentTime)}</span>
          <input
            type="range"
            className="seek-bar"
            min="0"
            max={duration || 0}
            step="0.1"
            value={currentTime}
            onChange={(e) => handleSeek(parseFloat(e.target.value))}
            disabled={!videoSrc}
            aria-label="Video timeline seek bar"
            title="Video timeline seek bar"
          />
          <span className="progress-time">{formatTime(duration)}</span>
        </div>

        <div className="control-buttons">
          <div className="btn-group">
            <button
              className="control-btn"
              onClick={() => handleSkip(-5)}
              disabled={!videoSrc}
              title="Rewind 5s"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 16.811c0 .857-.93 1.385-1.667.952l-6-3.468a1.124 1.124 0 0 1 0-1.904l6-3.468C20.07 8.5 21 9.028 21 9.885v6.926ZM12 16.811c0 .857-.93 1.385-1.667.952l-6-3.468a1.124 1.124 0 0 1 0-1.904l6-3.468C11.07 8.5 12 9.028 12 9.885v6.926Z" />
              </svg>
            </button>

            <button
              className="control-btn"
              id="playBtn"
              onClick={handlePlayPause}
              disabled={!videoSrc}
              title="Play/Pause"
            >
              {isPlaying ? (
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25v13.5m-7.5-13.5v13.5" />
                </svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" fill="currentColor" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 5.653c0-.856.917-1.398 1.667-.986l11.54 6.347a1.125 1.125 0 0 1 0 1.972l-11.54 6.347a1.125 1.125 0 0 1-1.667-.986V5.653Z" />
                </svg>
              )}
            </button>

            <button
              className="control-btn"
              onClick={() => handleSkip(5)}
              disabled={!videoSrc}
              title="Fast Forward 5s"
            >
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 8.689c0-.857.93-1.385 1.667-.952l6 3.468a1.124 1.124 0 0 1 0 1.904l-6 3.468C3.93 16.5 3 15.972 3 15.115V8.69ZM12 8.689c0-.857.93-1.385 1.667-.952l6 3.468a1.124 1.124 0 0 1 0 1.904l-6 3.468C12.93 16.5 12 15.972 12 15.115V8.69Z" />
              </svg>
            </button>
          </div>

          <div className="btn-group">
            <label htmlFor="speedSelect" className="speed-label">Speed:</label>
            <select
              id="speedSelect"
              className="playback-speed"
              value={playbackRate}
              onChange={handleSpeedChange}
              disabled={!videoSrc}
            >
              <option value="0.5">0.5x</option>
              <option value="1.0">1.0x</option>
              <option value="1.5">1.5x</option>
              <option value="2.0">2.0x</option>
            </select>
          </div>
        </div>
      </div>
    </div>
  );
}
