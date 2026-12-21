/**
 * Socket.IO client adapter placeholder for live queue and notification updates.
 * In the frontend-only phase, simulated event emitters drive live UI updates
 * without requiring a running Socket.IO server.
 */
export const SOCKET_URL =
  import.meta.env.VITE_SOCKET_URL || 'http://localhost:5000';

class MockSocketAdapter {
  constructor() {
    this.listeners = new Map();
    this.connected = false;
  }

  connect() {
    this.connected = true;
    return this;
  }

  disconnect() {
    this.connected = false;
  }

  on(event, handler) {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event).add(handler);
    return () => this.off(event, handler);
  }

  off(event, handler) {
    this.listeners.get(event)?.delete(handler);
  }

  emit(event, payload) {
    this.listeners.get(event)?.forEach((handler) => {
      try {
        handler(payload);
      } catch (err) {
        console.error(`Socket listener error for ${event}:`, err);
      }
    });
  }
}

export const socketClient = new MockSocketAdapter();
export default socketClient;
