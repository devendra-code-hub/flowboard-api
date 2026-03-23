/// <reference types="node" />
import { Router, Response } from 'express';
import Message from '../models/Message';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

// GET last 50 messages for a channel
router.get('/:channel', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const messages = await Message.find({ channel: req.params.channel })
      .sort({ createdAt: -1 }).limit(50).lean();
    res.json(messages.reverse());
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;