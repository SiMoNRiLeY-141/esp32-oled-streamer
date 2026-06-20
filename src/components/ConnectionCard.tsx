import { useState } from 'react';
import type { ConnectionState } from '../hooks/useWebSocket';

interface ConnectionCardProps {
  connectionState: ConnectionState;
  connect: (ip: string) => void;
  disconnect: () => void;
  isScanning: boolean;
  scanProgress: number;
  discoveredIPs: string[];
  scanSubnet: (prefix: string) => Promise<string[]>;
}

export function ConnectionCard({
  connectionState,
  connect,
  disconnect,
  isScanning,
  scanProgress,
  discoveredIPs,
  scanSubnet,
}: ConnectionCardProps) {
  const [ip, setIp] = useState('192.168.1.100');
  const [subnetPrefix, setSubnetPrefix] = useState('192.168.1');

  const handleToggleConnect = () => {
    if (connectionState === 'connected') {
      disconnect();
    } else {
      connect(ip);
    }
  };

  const getButtonText = () => {
    if (connectionState === 'connecting') return 'Connecting...';
    if (connectionState === 'connected') return 'Disconnect';
    return 'Connect to ESP32';
  };

  const handleStartScan = (e: React.MouseEvent) => {
    e.preventDefault();
    scanSubnet(subnetPrefix);
  };

  return (
    <div className="control-pane-content">
      <div className="form-group">
        <label htmlFor="ip">
          <span>ESP32 IP Address</span>
          <span className="tooltip-container">
            <span className="tooltip-icon">?</span>
            <span className="tooltip-text">Enter the local IP address displayed on the SSD1306 OLED screen when the ESP32 connects to your Wi-Fi network.</span>
          </span>
        </label>
        <input
          type="text"
          id="ip"
          value={ip}
          onChange={(e) => setIp(e.target.value)}
          placeholder="e.g. 192.168.1.50"
          disabled={connectionState === 'connecting' || isScanning}
        />
      </div>
      <button
        className="primary-btn"
        onClick={handleToggleConnect}
        disabled={connectionState === 'connecting' || isScanning}
      >
        {getButtonText()}
      </button>

      <div className="scanner-section">
        <div className="scanner-header">
          <span className="scanner-title">WiFi Network Scanner</span>
          <span className="tooltip-container">
            <span className="tooltip-icon">?</span>
            <span className="tooltip-text">Sweeps port 81 across the subnet range (1-254) in batches. Clicking discovered IPs autofills the IP input box above.</span>
          </span>
        </div>
        
        <div className="scanner-input-group">
          <input
            type="text"
            className="subnet-input"
            value={subnetPrefix}
            onChange={(e) => setSubnetPrefix(e.target.value)}
            placeholder="Subnet (e.g. 192.168.1)"
            disabled={isScanning || connectionState === 'connected'}
            aria-label="Subnet Prefix"
          />
          <button
            className="scan-btn"
            onClick={handleStartScan}
            disabled={isScanning || connectionState === 'connected'}
          >
            {isScanning ? `${scanProgress}%` : 'Scan'}
          </button>
        </div>

        {isScanning && (
          <div className="scan-progress-container">
            <div className="scan-progress-bar" style={{ width: `${scanProgress}%` }}></div>
          </div>
        )}

        {discoveredIPs.length > 0 && (
          <div className="discovered-list">
            <span className="discovered-label">Discovered ESP32s:</span>
            <div className="ips-container">
              {discoveredIPs.map((discoveredIp) => (
                <button
                  key={discoveredIp}
                  className={`ip-chip ${ip === discoveredIp ? 'active' : ''}`}
                  onClick={() => setIp(discoveredIp)}
                  title="Click to select IP"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor" className="chip-icon">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 17.25v1.007a3 3 0 0 1-.879 2.122L7.5 21h9l-.621-.621A3 3 0 0 1 15 18.257V17.25m6-12V15a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 15V5.25m18 0A2.25 2.25 0 0 0 18.75 3H5.25A2.25 2.25 0 0 0 3 5.25m18 0V12a2.25 2.25 0 0 1-2.25 2.25H5.25A2.25 2.25 0 0 1 3 12V5.25" />
                  </svg>
                  {discoveredIp}
                </button>
              ))}
            </div>
          </div>
        )}

        {!isScanning && discoveredIPs.length === 0 && (
          <div className="scanner-status-text">No active scans running. Enter subnet prefix and click Scan.</div>
        )}
      </div>
    </div>
  );
}
