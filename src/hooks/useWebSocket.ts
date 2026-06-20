import { useState, useRef, useEffect, useCallback } from 'react';

export type ConnectionState = 'disconnected' | 'connecting' | 'connected';

export function useWebSocket() {
  const [connectionState, setConnectionState] = useState<ConnectionState>('disconnected');
  const wsRef = useRef<WebSocket | null>(null);

  const connect = useCallback((ip: string) => {
    if (wsRef.current) {
      wsRef.current.close();
    }

    setConnectionState('connecting');

    try {
      const socket = new WebSocket(`ws://${ip}:81`);
      socket.binaryType = 'arraybuffer';

      socket.onopen = () => {
        wsRef.current = socket;
        setConnectionState('connected');
      };

      socket.onclose = () => {
        wsRef.current = null;
        setConnectionState('disconnected');
      };

      socket.onerror = (err) => {
        console.error('WebSocket Error:', err);
        socket.close();
      };
    } catch (error) {
      console.error('WebSocket connection error:', error);
      setConnectionState('disconnected');
    }
  }, []);

  const [isScanning, setIsScanning] = useState(false);
  const [scanProgress, setScanProgress] = useState(0);
  const [discoveredIPs, setDiscoveredIPs] = useState<string[]>([]);

  const scanSubnet = useCallback(async (subnetPrefix: string) => {
    setIsScanning(true);
    setScanProgress(0);
    setDiscoveredIPs([]);

    const batchSize = 16;
    const timeoutMs = 1200;
    const activeIps: string[] = [];

    for (let i = 1; i <= 254; i += batchSize) {
      const promises: Promise<void>[] = [];
      const end = Math.min(254, i + batchSize - 1);

      for (let ipSuffix = i; ipSuffix <= end; ipSuffix++) {
        const ip = `${subnetPrefix}.${ipSuffix}`;
        
        promises.push(
          new Promise<void>((resolve) => {
            let resolved = false;
            let ws: WebSocket | null = null;
            
            const timer = setTimeout(() => {
              if (!resolved) {
                resolved = true;
                if (ws) {
                  ws.close();
                }
                resolve();
              }
            }, timeoutMs);

            try {
              ws = new WebSocket(`ws://${ip}:81`);
              
              ws.onopen = () => {
                if (!resolved) {
                  resolved = true;
                  clearTimeout(timer);
                  activeIps.push(ip);
                  setDiscoveredIPs([...activeIps]);
                  if (ws) ws.close();
                  resolve();
                }
              };

              ws.onerror = () => {
                if (!resolved) {
                  resolved = true;
                  clearTimeout(timer);
                  if (ws) ws.close();
                  resolve();
                }
              };
            } catch {
              if (!resolved) {
                resolved = true;
                clearTimeout(timer);
                resolve();
              }
            }
          })
        );
      }

      await Promise.all(promises);
      setScanProgress(Math.round((end / 254) * 100));
    }

    setIsScanning(false);
    return activeIps;
  }, []);

  const disconnect = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.close();
    }
  }, []);

  const send = useCallback((data: Uint8Array) => {
    if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
      wsRef.current.send(data as unknown as ArrayBufferView<ArrayBuffer>);
      return true;
    }
    return false;
  }, []);

  useEffect(() => {
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, []);

  return {
    connectionState,
    connect,
    disconnect,
    send,
    isScanning,
    scanProgress,
    discoveredIPs,
    scanSubnet,
  };
}
