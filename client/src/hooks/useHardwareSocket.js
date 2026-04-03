import { useState, useEffect, useRef, useCallback } from 'react';

const RECONNECT_DELAY_MS = 3000;

function getHardwareSocketUrl() {
  const configuredUrl = import.meta.env.VITE_HARDWARE_WS_URL;
  if (configuredUrl) {
    return configuredUrl;
  }

  const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
  return `${protocol}//${window.location.hostname}:8080`;
}

/**
 * Custom hook that manages a persistent WebSocket connection to the hardware service.
 * Automatically reconnects on disconnect.
 *
 * @returns {{ lastMessage: Object|null, connected: boolean }}
 */
export function useHardwareSocket() {
  const [lastMessage, setLastMessage] = useState(null);
  const [connected, setConnected] = useState(false);
  const wsRef = useRef(null);
  const reconnectTimer = useRef(null);
  const isMounted = useRef(true);

  const connect = useCallback(() => {
    if (!isMounted.current) return;

    try {
      const ws = new WebSocket(getHardwareSocketUrl());
      wsRef.current = ws;

      ws.onopen = () => {
        if (!isMounted.current) return;
        console.log('🟢 WebSocket connected to hardware service');
        setConnected(true);
      };

      ws.onmessage = (event) => {
        if (!isMounted.current) return;
        try {
          const parsed = JSON.parse(event.data);
          setLastMessage(parsed);
        } catch (err) {
          console.warn('WebSocket: Could not parse message', event.data);
        }
      };

      ws.onclose = () => {
        if (!isMounted.current) return;
        console.warn('🔴 WebSocket disconnected — will retry in 3s');
        setConnected(false);
        reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY_MS);
      };

      ws.onerror = (err) => {
        console.error('WebSocket error:', err);
        ws.close(); // triggers onclose → reconnect
      };
    } catch (err) {
      console.error('Failed to create WebSocket:', err);
      reconnectTimer.current = setTimeout(connect, RECONNECT_DELAY_MS);
    }
  }, []);

  useEffect(() => {
    isMounted.current = true;
    connect();

    return () => {
      isMounted.current = false;
      clearTimeout(reconnectTimer.current);
      if (wsRef.current) {
        wsRef.current.onclose = null; // prevent reconnect on intentional unmount
        wsRef.current.close();
      }
    };
  }, [connect]);

  return { lastMessage, connected };
}
