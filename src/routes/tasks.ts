/// <reference types="node" />
import { Router, Response } from 'express';
import { z } from 'zod';
import Task from '../models/Task';
import { authenticate, AuthRequest } from '../middleware/auth';

const router = Router();

const taskSchema = z.object({
  title:       z.string().min(1).max(200),
  description: z.string().max(1000).optional(),
  status:      z.enum(['todo','inprogress','done']).optional(),
  assignee:    z.string().optional(),
  priority:    z.enum(['low','medium','high']).optional(),
});

// GET all tasks
router.get('/', authenticate, async (_req: AuthRequest, res: Response): Promise<void> => {
  try {
    const tasks = await Task.find().sort({ createdAt: -1 }).lean();
    res.json(tasks);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// POST create task
router.post('/', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  const parsed = taskSchema.safeParse(req.body);
  if (!parsed.success) { res.status(400).json({ error: parsed.error.flatten() }); return; }
  try {
    const task = await Task.create({
      ...parsed.data,
      createdBy: req.user!.userId,
      createdByName: req.user!.username,
    });
    res.status(201).json(task);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// PATCH update task status/details
router.patch('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!task) { res.status(404).json({ error: 'Task not found' }); return; }
    res.json(task);
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

// DELETE task
router.delete('/:id', authenticate, async (req: AuthRequest, res: Response): Promise<void> => {
  try {
    await Task.findByIdAndDelete(req.params.id);
    res.json({ message: 'Task deleted' });
  } catch (e: any) { res.status(500).json({ error: e.message }); }
});

export default router;