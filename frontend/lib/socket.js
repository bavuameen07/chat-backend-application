import { io } from 'socket.io-client';
import { getToken, SOCKET_URL } from './api';
export function createSocket() {
  const token = getToken();
  if (!token) return null;
  return io(SOCKET_URL, { auth: { token }, withCredentials: true, reconnection: true, reconnectionAttempts: Infinity, reconnectionDelay: 500, reconnectionDelayMax: 5000 });
}
