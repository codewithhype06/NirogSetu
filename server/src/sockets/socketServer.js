import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Appointment } from '../models/Appointment.js';
import { authTokenConfig } from '../services/authService.js';
import { isValidObjectId } from '../utils/validation.js';

export function initSocketServer(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: env.clientOrigins,
      methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE'],
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const authHeader = socket.handshake.headers?.authorization || '';
      const rawToken =
        socket.handshake.auth?.token ||
        (/^Bearer ([^\s]+)$/i.exec(authHeader)?.[1] ?? '');
      if (!rawToken) {
        return next(new Error('Authentication required'));
      }
      const claims = jwt.verify(rawToken, env.jwtSecret, {
        algorithms: ['HS256'],
        issuer: authTokenConfig.issuer,
        audience: authTokenConfig.audience,
      });
      if (typeof claims === 'string' || typeof claims.sub !== 'string' || !Number.isInteger(claims.sv)) {
        return next(new Error('Invalid authentication token'));
      }
      const user = await User.findById(claims.sub).select('+sessionVersion');
      if (!user || user.status !== 'active' || user.sessionVersion !== claims.sv) {
        return next(new Error('Invalid or expired authentication token'));
      }
      socket.user = user;
      return next();
    } catch {
      return next(new Error('Invalid or expired authentication token'));
    }
  });

  io.on('connection', (socket) => {
    const user = socket.user;
    if (user) {
      socket.join(`user:${user._id.toString()}`);
    }

    socket.on('queue:subscribe', async ({ doctorId } = {}, ack) => {
      try {
        if (!user || !isValidObjectId(doctorId)) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Invalid doctorId' });
          return;
        }
        let allowed = false;
        if (user.role === 'doctor' && user._id.toString() === doctorId) {
          allowed = true;
        } else if (user.role === 'hospital_admin' && user.hospital) {
          const doctor = await User.findOne({ _id: doctorId, role: 'doctor', hospital: user.hospital }).select('_id');
          allowed = Boolean(doctor);
        } else if (user.role === 'patient') {
          const hasAppointment = await Appointment.exists({
            patient: user._id,
            doctor: doctorId,
            status: { $in: ['pending', 'confirmed'] },
          });
          allowed = Boolean(hasAppointment);
        }
        if (!allowed) {
          if (typeof ack === 'function') ack({ ok: false, message: 'Unauthorized queue room' });
          return;
        }
        socket.join(`doctor-queue:${doctorId}`);
        if (typeof ack === 'function') ack({ ok: true });
      } catch {
        if (typeof ack === 'function') ack({ ok: false, message: 'Queue subscription failed' });
      }
    });

    socket.on('disconnect', () => {
      // Socket.IO cleans up room memberships automatically
    });
  });

  return io;
}
