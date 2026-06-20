import React from 'react';

interface OledPreviewProps {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
  onExportCArray: () => void;
}

export function OledPreview({ canvasRef, onExportCArray }: OledPreviewProps) {
  return (
    <div className="monitor-card">
      <div className="card-title">
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
        </svg>
        OLED Broadcast Preview
      </div>

      <div className="oled-display-container">
        <div className="oled-board">
          <div className="oled-pins">
            <div className="oled-pin" title="GND"></div>
            <div className="oled-pin" title="VCC"></div>
            <div className="oled-pin" title="SCL"></div>
            <div className="oled-pin" title="SDA"></div>
          </div>
          <div className="oled-screen-frame">
            <canvas ref={canvasRef} id="preview" className="oled-screen" width="128" height="64"></canvas>
          </div>
          <div className="oled-label">
            <div className="oled-pulse-group">
              <div className="oled-pulse"></div>
              <span>SSD1306 OLED (128x64)</span>
            </div>
            <button className="export-btn" onClick={onExportCArray}>
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 0 0 5.25 21h13.5A2.25 2.25 0 0 0 21 18.75V16.5M16.5 12 12 16.5m0 0L7.5 12m4.5 4.5V3" />
              </svg>
              Generate C-Array
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
