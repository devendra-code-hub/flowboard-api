/// <reference types="node" />
import { Router, Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import User from '../models/User';
import { config } from '../config';

const router = Router();

const registerSchema = z.object({
  username: z.string().min(3).max(30),
  email: z.string().email(),
  password: z.string().min(6),
});

router.post('/register', async (req: Request, res: Response): Promise<void> => {
  const parsed = registerSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  const { username, email, password } = parsed.data;
  try {
    const exists = await User.findOne({ $or: [{ email }, { username }] });
    if (exists) { res.status(409).json({ error: 'Email or username already taken' }); return; }
    const hashed = await bcrypt.hash(password, 10);
    const user = await User.create({ username, email, password: hashed });
    const token = jwt.sign(
      { userId: user._id, email: user.email, username: user.username },
      config.jwtSecret, { expiresIn: '7d' }
    );
    res.status(201).json({ message: 'Registered successfully', token, username: user.username });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

router.post('/login', async (req: Request, res: Response): Promise<void> => {
  const { email, password } = req.body;
  try {
    const user = await User.findOne({ email });
    if (!user || !(await bcrypt.compare(password, user.password))) {
      res.status(401).json({ error: 'Invalid credentials' }); return;
    }
    const token = jwt.sign(
      { userId: user._id, email: user.email, username: user.username },
      config.jwtSecret, { expiresIn: '7d' }
    );
    res.json({ message: 'Login successful', token, username: user.username });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;