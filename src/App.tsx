import { useState, useRef, useEffect } from 'react';
import { useWebSocket } from './hooks/useWebSocket';
import { useImageProcessor } from './hooks/useImageProcessor';
import { ConnectionCard } from './components/ConnectionCard';
import { VideoSourceCard } from './components/VideoSourceCard';
import { ImageAdjustmentCard } from './components/ImageAdjustmentCard';
import { ZoomCropCard } from './components/ZoomCropCard';
import { SourceMonitor } from './components/SourceMonitor';
import { OledPreview } from './components/OledPreview';
import espCode from '../esp.ino?raw';

function App() {
  const [videoSrc, setVideoSrc] = useState<string | null>(null);
  const [selectedFilename, setSelectedFilename] = useState('');
  const [targetFPS, setTargetFPS] = useState(15);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackRate, setPlaybackRate] = useState(1.0);
  const [activeTab, setActiveTab] = useState<'connection' | 'source' | 'adjust' | 'zoom'>('connection');

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const {
    connectionState,
    connect,
    disconnect,
    send,
    isScanning,
    scanProgress,
    discoveredIPs,
    scanSubnet,
  } = useWebSocket();

  const [showModal, setShowModal] = useState(false);
  const [exportCode, setExportCode] = useState('');
  const [copied, setCopied] = useState(false);
  const [espCopied, setEspCopied] = useState(false);

  const {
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
  } = useImageProcessor(videoRef, canvasRef, send);

  const handleExportCArray = () => {
    const code = getCArrayCode(selectedFilename || 'stream_frame');
    setExportCode(code);
    setShowModal(true);
  };

  const handleCopyCode = () => {
    navigator.clipboard.writeText(exportCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // File loading
  const handleFileChange = (file: File) => {
    setSelectedFilename(file.name);
    if (videoSrc) {
      URL.revokeObjectURL(videoSrc);
    }
    setVideoSrc(URL.createObjectURL(file));
    setIsPlaying(false);
  };

  const handleMetadataLoaded = () => {
    calculateCropBoxBase();
    setIsPlaying(true);
    if (videoRef.current) {
      videoRef.current.play().catch(console.error);
    }
  };

  // Streaming loop
  useEffect(() => {
    if (!isPlaying || !videoSrc) return;

    const interval = setInterval(() => {
      processFrame(true);
    }, 1000 / targetFPS);

    return () => clearInterval(interval);
  }, [isPlaying, videoSrc, targetFPS, processFrame]);

  // Clean up object URL on unmount
  useEffect(() => {
    return () => {
      if (videoSrc) {
        URL.revokeObjectURL(videoSrc);
      }
    };
  }, [videoSrc]);

  return (
    <>
      <header>
        <h1>ESP32 <span>OLED Live Streamer</span></h1>
        <div id="statusBadge" className={`status-badge ${connectionState}`}>
          <div className="status-dot"></div>
          <span id="statusText">
            {connectionState === 'connected' && 'Connected'}
            {connectionState === 'connecting' && 'Connecting...'}
            {connectionState === 'disconnected' && 'Disconnected'}
          </span>
        </div>
      </header>

      <div className="dashboard">
        {/* Left Side: Sidebar Controllers */}
        <div className="sidebar">
          <div className="card control-deck">
            <div className="control-tabs">
              <button
                className={`tab-btn ${activeTab === 'connection' ? 'active' : ''}`}
                onClick={() => setActiveTab('connection')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 3v1.5M4.5 8.25H3m18 0h-1.5M4.5 12H3m18 0h-1.5m-15 3.75H3m18 0h-1.5M8.25 19.5V21M12 3v1.5m0 15V21m3.75-18v1.5m0 15V21m-9-1.5h10.5a2.25 2.25 0 0 0 2.25-2.25V6.75a2.25 2.25 0 0 0-2.25-2.25H6.75A2.25 2.25 0 0 0 4.5 6.75v10.5a2.25 2.25 0 0 0 2.25 2.25Zm.75-12h9v9h-9v-9Z" />
                </svg>
                <span>WiFi</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'source' ? 'active' : ''}`}
                onClick={() => setActiveTab('source')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m15.75 10.5 4.72-4.72a.75.75 0 0 1 1.28.53v11.38a.75.75 0 0 1-1.28.53l-4.72-4.72M4.5 18.75h9a2.25 2.25 0 0 0 2.25-2.25v-9a2.25 2.25 0 0 0-2.25-2.25h-9A2.25 2.25 0 0 0 2.25 7.5v9a2.25 2.25 0 0 0 2.25 2.25Z" />
                </svg>
                <span>Source</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'adjust' ? 'active' : ''}`}
                onClick={() => setActiveTab('adjust')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 6h9.75M10.5 6a1.5 1.5 0 1 1-3 0m3 0a1.5 1.5 0 1 0-3 0M3.75 6H7.5m3 12h9.75m-9.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 1 0-3 0m-3.75 0H7.5m9-6h3.75m-3.75 0a1.5 1.5 0 0 1-3 0m3 0a1.5 1.5 0 1 0-3 0m-9.75 0h9.75" />
                </svg>
                <span>Adjust</span>
              </button>
              <button
                className={`tab-btn ${activeTab === 'zoom' ? 'active' : ''}`}
                onClick={() => setActiveTab('zoom')}
              >
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="m21 21-5.197-5.197m0 0A7.5 7.5 0 1 0 5.196 5.196a7.5 7.5 0 0 0 10.602 10.602ZM10.5 7.5v6m3-3h-6" />
                </svg>
                <span>Zoom</span>
              </button>
            </div>
            <div className="tab-viewport">
              <div className={`tab-pane ${activeTab === 'connection' ? 'active' : ''}`}>
                <ConnectionCard
                  connectionState={connectionState}
                  connect={connect}
                  disconnect={disconnect}
                  isScanning={isScanning}
                  scanProgress={scanProgress}
                  discoveredIPs={discoveredIPs}
                  scanSubnet={scanSubnet}
                />
              </div>
              <div className={`tab-pane ${activeTab === 'source' ? 'active' : ''}`}>
                <VideoSourceCard
                  onFileChange={handleFileChange}
                  selectedFilename={selectedFilename}
                />
              </div>
              <div className={`tab-pane ${activeTab === 'adjust' ? 'active' : ''}`}>
                <ImageAdjustmentCard
                  renderMode={renderMode}
                  setRenderMode={setRenderMode}
                  threshold={threshold}
                  setThreshold={setThreshold}
                  sharpenStrength={sharpenStrength}
                  setSharpenStrength={setSharpenStrength}
                  contrast={contrast}
                  setContrast={setContrast}
                  adaptiveWindow={adaptiveWindow}
                  setAdaptiveWindow={setAdaptiveWindow}
                  adaptiveSensitivity={adaptiveSensitivity}
                  setAdaptiveSensitivity={setAdaptiveSensitivity}
                  targetFPS={targetFPS}
                  setTargetFPS={setTargetFPS}
                  invertColors={invertColors}
                  setInvertColors={setInvertColors}
                  rotation={rotation}
                  setRotation={setRotation}
                />
              </div>
              <div className={`tab-pane ${activeTab === 'zoom' ? 'active' : ''}`}>
                <ZoomCropCard
                  crop={crop}
                  updateZoom={updateZoom}
                  resetZoomPan={resetZoomPan}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Right Side: Monitors Workspace */}
        <div className="workspace">
          <div className="monitors-grid">
            <SourceMonitor
              key={videoSrc || 'no-video'}
              videoRef={videoRef}
              videoSrc={videoSrc}
              crop={crop}
              updatePan={updatePan}
              onMetadataLoaded={handleMetadataLoaded}
              playbackRate={playbackRate}
              setPlaybackRate={setPlaybackRate}
              isPlaying={isPlaying}
              setIsPlaying={setIsPlaying}
            />
            <OledPreview canvasRef={canvasRef} onExportCArray={handleExportCArray} />
          </div>

          {/* Quick Instructions & Hardware Setup info panel */}
          <div className="card instructions-card info-grid">
            <div className="instructions-section">
              <details open>
                <summary className="card-title collapsible-title">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="m11.25 11.25.041-.02a.75.75 0 1 1 1.055.955l-.041.02-.471.242V13.5a.75.75 0 0 1-1.5 0v-2.25zM12.75 9a.75.75 0 1 1-1.5 0 .75.75 0 0 1 1.5 0zM22.25 12c0 5.66-4.59 10.25-10.25 10.25S1.75 17.66 1.75 12 6.34 1.75 12 1.75 22.25 6.34 22.25 12z" />
                  </svg>
                  <span>Streaming Instructions & Info</span>
                  <span className="accordion-arrow">▼</span>
                </summary>
                <ul className="instructions-list">
                  <li><strong>Pan & Zoom:</strong> Use the Zoom Level slider in the sidebar, or simply click/touch and drag directly inside the Source Monitor to crop. The dashed crop box indicates what is being broadcasted.</li>
                  <li><strong>Dithering vs Threshold:</strong> Standard Thresholding outputs high contrast binary images. Floyd-Steinberg Dithering simulates grayscale gradients on the monochrome display. Adaptive Thresholding performs local binarization, preserving crisp text edges on variable color backgrounds.</li>
                  <li><strong>Bandwidth & FPS:</strong> Adjust the Target FPS to balance network speed with smooth playback. Grayscale processing uses optimized static buffers to achieve high frame rates (up to 30 FPS) with zero frame drops.</li>
                </ul>
              </details>
            </div>
            
            <div className="instructions-section">
              <details>
                <summary className="card-title collapsible-title">
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 0 1 1.37.49l1.296 2.247a1.125 1.125 0 0 1-.26 1.43l-1.003.828c-.293.241-.438.613-.43.992a7.723 7.723 0 0 1 0 .255c-.008.378.137.75.43.991l1.004.827c.424.35.534.954.26 1.43l-1.297 2.247a1.125 1.125 0 0 1-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 0 1-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 0 1-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 0 1-1.369-.49l-1.297-2.247a1.125 1.125 0 0 1 .26-1.43l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 0 1 0-.255c.007-.378-.138-.75-.43-.991l-1.004-.827a1.125 1.125 0 0 1-.26-1.43l1.297-2.247a1.125 1.125 0 0 1 1.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.645-.869l.214-1.28Z" />
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z" />
                  </svg>
                  <span>ESP32 & OLED Hardware Setup</span>
                  <span className="accordion-arrow">▼</span>
                </summary>
                <div className="hardware-setup-content">
                  <p>Connect your <strong>SSD1306 OLED Screen</strong> (I2C interface version) to your <strong>ESP32 Dev Board</strong> using hardware pins:</p>
                  <table className="hardware-table">
                    <thead>
                      <tr>
                        <th>OLED Pin</th>
                        <th>ESP32 Pin</th>
                        <th>Connection Description</th>
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td><strong>VCC</strong></td>
                        <td><strong>3.3V</strong></td>
                        <td>Power Input (ensure 3.3V, 5V can damage screen display)</td>
                      </tr>
                      <tr>
                        <td><strong>GND</strong></td>
                        <td><strong>GND</strong></td>
                        <td>Ground reference reference</td>
                      </tr>
                      <tr>
                        <td><strong>SDA</strong></td>
                        <td><strong>GPIO 21</strong></td>
                        <td>I2C Serial Data connection</td>
                      </tr>
                      <tr>
                        <td><strong>SCL</strong></td>
                        <td><strong>GPIO 22</strong></td>
                        <td>I2C Serial Clock connection</td>
                      </tr>
                    </tbody>
                  </table>
                  <p className="setup-note"><strong>Flashing:</strong> Connect ESP32 to PC, open <code>esp.ino</code> in Arduino IDE. Install libraries (<em>Adafruit SSD1306, Adafruit GFX, WebSockets</em>), edit Wi-Fi credentials, and flash. Once connected, your ESP32 IP will appear on the display screen.</p>
                  
                  <div className="esp-code-section">
                    <details>
                      <summary className="esp-code-summary">
                        <span>Show Arduino IDE Firmware Code (esp.ino)</span>
                        <span className="accordion-arrow">▼</span>
                      </summary>
                      <div className="code-container">
                        <pre><code>{espCode}</code></pre>
                        <button
                          className="copy-btn"
                          onClick={() => {
                            navigator.clipboard.writeText(espCode).then(() => {
                              setEspCopied(true);
                              setTimeout(() => setEspCopied(false), 2000);
                            });
                          }}
                        >
                          {espCopied ? 'Copied Arduino Code!' : 'Copy Arduino Code'}
                        </button>
                      </div>
                    </details>
                  </div>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      {showModal && (
        <div className="modal-overlay" onClick={() => setShowModal(false)}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>C-Array Code Exporter</h3>
              <button className="close-btn" onClick={() => setShowModal(false)} aria-label="Close modal">×</button>
            </div>
            <div className="modal-body">
              <p>Copy the Arduino-compatible hex array below to static load this frame on your SSD1306 OLED screen:</p>
              <div className="code-container">
                <pre><code id="exportCodeBlock">{exportCode}</code></pre>
                <button className="copy-btn" onClick={handleCopyCode}>
                  {copied ? 'Copied!' : 'Copy Code'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

export default App;
