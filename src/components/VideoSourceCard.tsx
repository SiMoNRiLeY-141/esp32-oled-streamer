import React, { useRef } from 'react';

interface VideoSourceCardProps {
  onFileChange: (file: File) => void;
  selectedFilename: string;
}

export function VideoSourceCard({ onFileChange, selectedFilename }: VideoSourceCardProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleLabelClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onFileChange(file);
    }
  };

  return (
    <div className="control-pane-content">
      <div
        id="uploadLabel"
        className="upload-area"
        onClick={handleLabelClick}
      >
        <span className="tooltip-container source-tooltip">
          <span className="tooltip-icon">?</span>
          <span className="tooltip-text">Select any local video file. Video decoding, scaling, and dithering are processed completely locally in the browser with zero data sent to external servers.</span>
        </span>
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 16.5V9.75m0 0 3 3m-3-3-3 3M6.75 19.5a4.5 4.5 0 0 1-1.41-8.775 5.25 5.25 0 0 1 10.233-2.33 3 3 0 0 1 3.758 3.848A3.752 3.752 0 0 1 18 19.5H6.75Z" />
        </svg>
        <span>Click to upload MP4/WebM video</span>
        <span className="filename" id="selectedFilename">
          {selectedFilename || 'No file chosen'}
        </span>
      </div>
      <input
        type="file"
        id="videoFile"
        ref={fileInputRef}
        accept="video/*"
        onChange={handleFileChange}
      />
    </div>
  );
}
