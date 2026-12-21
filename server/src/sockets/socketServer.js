import { Server } from 'socket.io';
import { env } from '../config/env.js';

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.on('connection', (socket) => {
    console.log(`[NirogSetu Socket] Client connected: ${socket.id}`);

    socket.on('queue:subscribe', ({ doctorId }) => {
      if (doctorId) {
        socket.join(`doctor-queue:${doctorId}`);
      }
    });

    socket.on('disconnect', (reason) => {
      console.log(`[NirogSetu Socket] Client disconnected (${socket.id}): ${reason}`);
    });
  });

  return io;
}
