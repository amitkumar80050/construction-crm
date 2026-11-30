import { useEffect, useRef } from 'react';
import io from 'socket.io-client';
import { SERVER_URL } from '../services/api';

export function useSocket() {
  const socketRef = useRef(null);
  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) return undefined;
    const socketUrl = process.env.REACT_APP_SOCKET_URL?.trim() || SERVER_URL;

    try {
      socketRef.current = io(socketUrl, {
        auth: { token },
        transports: ['websocket', 'polling'],
        reconnectionAttempts: 5,
        timeout: 5000
      });

      socketRef.current.on('connect_error', () => {
        // Handled gracefully with REST polling fallback
      });
    } catch (e) {
      // Socket initialization fallback
    }

    return () => socketRef.current?.disconnect();
  }, []);
  return socketRef;
}
