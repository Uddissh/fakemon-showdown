/**
 * Fakemon Chaos — Battle Server Entry Point
 * File:  server/index.ts
 * Repo:  fakemon-showdown
 * 
 * WebSocket battle server with JWT authentication
 */

import express from 'express';
import { WebSocketServer, WebSocket } from 'ws';
import jwt from 'jsonwebtoken';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 8000;
const JWT_SECRET = process.env.JWT_SHARED_SECRET;

if (!JWT_SECRET) {
  throw new Error('JWT_SHARED_SECRET is not set in .env');
}

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'fakemon-showdown',
    timestamp: new Date().toISOString(),
  });
});

// Basic info endpoint
app.get('/api/info', (req, res) => {
  res.json({
    service: 'fakemon-showdown',
    version: '1.0.0',
    formats: ['chaos', 'total_chaos'],
  });
});

// Create HTTP server
const server = app.listen(PORT, () => {
  console.log(`[fakemon-showdown] HTTP server on port ${PORT}`);
  console.log(`[fakemon-showdown] Health check: http://localhost:${PORT}/health`);
});

// Create WebSocket server for battles
const wss = new WebSocketServer({ 
  server, 
  path: '/showdown',
  verifyClient: (info, callback) => {
    // Verify JWT from handshake
    const token = info.req.headers['authorization']?.replace('Bearer ', '');
    
    if (!token) {
      return callback(false, 401, 'No token provided');
    }
    
    try {
      const payload = jwt.verify(token, JWT_SECRET);
      // Attach user info to the connection
      (info.req as any).user = payload;
      callback(true);
    } catch (err) {
      callback(false, 401, 'Invalid or expired token');
    }
  },
});

wss.on('connection', (ws: WebSocket, req: express.Request) => {
  const user = (req as any).user;
  console.log(`[WS] User ${user.username} (${user.sub}) connected`);
  
  ws.on('message', (data: Buffer) => {
    // TODO: Handle battle actions
    const message = JSON.parse(data.toString());
    console.log(`[WS] Message from ${user.username}:`, message.type);
  });
  
  ws.on('close', () => {
    console.log(`[WS] User ${user.username} disconnected`);
  });
  
  ws.on('error', (err) => {
    console.error(`[WS] Error for ${user.username}:`, err);
  });
  
  // Send welcome message
  ws.send(JSON.stringify({
    type: 'welcome',
    userId: user.sub,
    username: user.username,
    tier: user.tier,
  }));
});

console.log(`[fakemon-showdown] WebSocket server ready at ws://localhost:${PORT}/showdown`);

export default app;