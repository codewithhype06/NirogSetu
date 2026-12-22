import { getDatabaseStatus } from '../config/db.js';
import { env } from '../config/env.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getHealthStatus = asyncHandler(async (_req, res) => {
  const db = getDatabaseStatus();
  const database = env.isProduction
    ? { state: db.state, readyState: db.readyState }
    : db;

  res.status(200).json({
    success: true,
    service: 'nirogsetu-server',
    environment: env.nodeEnv,
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    database,
  });
});
