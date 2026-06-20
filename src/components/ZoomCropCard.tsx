import type { CropState } from '../hooks/useImageProcessor';

interface ZoomCropCardProps {
  crop: CropState;
  updateZoom: (zoom: number) => void;
  resetZoomPan: () => void;
}

export function ZoomCropCard({ crop, updateZoom, resetZoomPan }: ZoomCropCardProps) {
  const getPanText = () => {
    const x = ((crop.centerX - 0.5) * 100).toFixed(0);
    const y = ((crop.centerY - 0.5) * 100).toFixed(0);
    return `X: ${x}%, Y: ${y}%`;
  };

  return (
    <div className="control-pane-content">
      <div className="form-group">
        <label htmlFor="zoomSlider">
          <span className="label-title-group">
            <span>Zoom Level</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Scales the crop boundary region. Panning bounds lock dynamically to the video edges based on this zoom factor.</span>
            </span>
          </span>
          <span className="label-val" id="zoomReadout">{crop.zoomLevel.toFixed(1)}x</span>
        </label>
        <div className="slider-container">
          <input
            type="range"
            id="zoomSlider"
            min="1"
            max="5"
            step="0.1"
            value={crop.zoomLevel}
            onChange={(e) => updateZoom(parseFloat(e.target.value))}
            aria-label="Zoom Level"
          />
        </div>
      </div>
      <div className="form-group">
        <label>
          <span className="label-title-group">
            <span>Pan Center</span>
            <span className="tooltip-container">
              <span className="tooltip-icon">?</span>
              <span className="tooltip-text">Normalized crop center coordinates relative to video boundaries. Drag directly inside the Source Monitor to pan.</span>
            </span>
          </span>
          <span className="label-val" id="panReadout">{getPanText()}</span>
        </label>
      </div>
      <button className="primary-btn btn-outline" onClick={resetZoomPan}>
        Reset Crop Area
      </button>
    </div>
  );
}
