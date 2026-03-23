/// <reference types="node" />
import express from 'express';
import { createServer } from 'http';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import mongoose from 'mongoose';
import path from 'path';
import { config } from './config';
import authRouter from './routes/auth';
import messagesRouter from './routes/messages';
import tasksRouter from './routes/tasks';
import { initSocket } from './socket';
import { errorHandler } from './middleware/errorHandler';

const app = express();
const httpServer = createServer(app);

// ── Global Middleware ──
app.use(helmet({ contentSecurityPolicy: false }));
app.use(cors());
app.use(morgan('dev'));
app.use(express.json({ limit: '10kb' }));

// ── Static Frontend ──
app.use(express.static(path.join(__dirname, '../public')));

// ── REST Routes ──
app.use('/api/auth', authRouter);
app.use('/api/messages', messagesRouter);
app.use('/api/tasks', tasksRouter);

// ── Health ──
app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'FlowBoard API' }));

// ── Error Handler ──
app.use(errorHandler);

// ── Init Socket.io ──
initSocket(httpServer);

// ── Start ──
const start = async () => {
  try {
    await mongoose.connect(config.mongoUri);
    console.log('✅ MongoDB connected');
  } catch (e) {
    console.error('❌ MongoDB connection failed:', e);
    process.exit(1);
  }
  httpServer.listen(config.port, () => {
    console.log(`🚀 FlowBoard running on http://localhost:${config.port}`);
    console.log(`📋 Health: http://localhost:${config.port}/api/health`);
  });
};

start();