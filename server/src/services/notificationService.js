import { Notification } from '../models/Notification.js';

export async function createNotification({
  io = null,
  recipient,
  hospital = null,
  type = 'system',
  title,
  message,
  metadata = undefined,
}) {
  if (!recipient || !title || !message) return null;
  const doc = await Notification.create({
    recipient,
    hospital,
    type,
    title: String(title).slice(0, 160),
    message: String(message).slice(0, 500),
    metadata,
  });

  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', {
      id: doc._id.toString(),
      type: doc.type,
      title: doc.title,
      message: doc.message,
      read: doc.read,
      createdAt: doc.createdAt,
      metadata: doc.metadata,
    });
  }
  return doc;
}

export function emitQueueUpdate(io, doctorId, payload) {
  if (!io || !doctorId) return;
  io.to(`doctor-queue:${doctorId.toString()}`).emit('queue:updated', {
    doctorId: doctorId.toString(),
    ...payload,
    emittedAt: new Date().toISOString(),
  });
}
