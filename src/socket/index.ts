/// <reference types="node" />
import { Server as SocketServer } from 'socket.io';
import { Server as HttpServer } from 'http';
import jwt from 'jsonwebtoken';
import Message from '../models/Message';
import Task from '../models/Task';
import { config } from '../config';

interface OnlineUser {
  userId: string;
  username: string;
  socketId: string;
}

const onlineUsers: Map<string, OnlineUser> = new Map();

export const initSocket = (httpServer: HttpServer): SocketServer => {
  const io = new SocketServer(httpServer, {
    cors: { origin: '*', methods: ['GET','POST'] }
  });

  // ── JWT auth for sockets ──
  io.use((socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      const decoded = jwt.verify(token, config.jwtSecret) as any;
      socket.data.user = decoded;
      next();
    } catch { next(new Error('Invalid token')); }
  });

  io.on('connection', (socket) => {
    const user = socket.data.user;
    console.log(`✅ ${user.username} connected`);

    // Track online users
    onlineUsers.set(user.userId, { userId: user.userId, username: user.username, socketId: socket.id });
    io.emit('online_users', Array.from(onlineUsers.values()));

    // ── Join a channel ──
    socket.on('join_channel', (channel: string) => {
      socket.join(channel);
      socket.to(channel).emit('user_joined', { username: user.username, channel });
    });

    // ── Send a message ──
    socket.on('send_message', async (data: { content: string; channel: string }) => {
      if (!data.content?.trim() || !data.channel) return;
      try {
        const message = await Message.create({
          content: data.content.trim(),
          author: user.userId,
          authorName: user.username,
          channel: data.channel,
        });
        // Broadcast to everyone in the channel
        io.to(data.channel).emit('new_message', {
          _id: message._id,
          content: message.content,
          authorName: message.authorName,
          channel: message.channel,
          createdAt: message.createdAt,
        });
      } catch (e) { console.error('Message save error:', e); }
    });

    // ── Typing indicator ──
    socket.on('typing', (data: { channel: string; isTyping: boolean }) => {
      socket.to(data.channel).emit('user_typing', {
        username: user.username,
        isTyping: data.isTyping,
      });
    });

    // ── Task events ──
    socket.on('task_created', (task) => {
      io.emit('task_update', { type: 'created', task });
    });

    socket.on('task_moved', async (data: { taskId: string; status: string }) => {
      try {
        const task = await Task.findByIdAndUpdate(
          data.taskId, { status: data.status }, { new: true }
        );
        io.emit('task_update', { type: 'moved', task });
      } catch (e) { console.error('Task move error:', e); }
    });

    socket.on('task_deleted', (taskId: string) => {
      io.emit('task_update', { type: 'deleted', taskId });
    });

    // ── Disconnect ──
    socket.on('disconnect', () => {
      onlineUsers.delete(user.userId);
      io.emit('online_users', Array.from(onlineUsers.values()));
      console.log(`❌ ${user.username} disconnected`);
    });
  });

  return io;
};