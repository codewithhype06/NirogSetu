import http from 'http';
import app from './app.js';
import { connectDB, disconnectDB } from './config/db.js';
import { env } from './config/env.js';
import { initSocketServer } from './sockets/socketServer.js';

async function startServer() {
  if (env.mongoRequired) {
    await connectDB();
  } else {
    connectDB().catch((err) => {
      console.error('[NirogSetu DB] Background connection error:', err.message);
    });
  }

  const httpServer = http.createServer(app);
  const io = initSocketServer(httpServer);
  app.set('io', io);

  httpServer.listen(env.port, () => {
    console.log(
      `[NirogSetu Server] Listening on http://localhost:${env.port} (${env.nodeEnv})`
    );
    console.log(
      `[NirogSetu Server] Health check: http://localhost:${env.port}/api/v1/health`
    );
  });

  const shutdown = async (signal) => {
    console.log(`\n[NirogSetu Server] Received ${signal}. Shutting down gracefully...`);
    httpServer.close(async () => {
      await disconnectDB();
      process.exit(0);
    });
  };

  process.on('SIGINT', () => shutdown('SIGINT'));
  process.on('SIGTERM', () => shutdown('SIGTERM'));
}

startServer().catch((err) => {
  console.error('[NirogSetu Server] Fatal startup error:', err);
  process.exit(1);
});
