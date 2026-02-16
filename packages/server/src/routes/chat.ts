import { Router } from 'express';
import {
  getChatMessages,
  createChatMessage,
  clearChatHistory,
} from '@skilltree/db';
import { processChat } from '../services/ai-chat.js';

const router = Router();

// GET /api/chat/history
router.get('/history', (req, res) => {
  const limit = req.query.limit ? Number(req.query.limit) : 50;
  const messages = getChatMessages(limit);
  res.json(messages);
});

// POST /api/chat
router.post('/', async (req, res) => {
  const { message } = req.body;
  if (!message || typeof message !== 'string') {
    return res.status(400).json({ error: 'message is required' });
  }

  // Save user message
  createChatMessage('user', message);

  // Build context from recent messages
  const recentMessages = getChatMessages(20);
  const contextMessages = recentMessages.map((m) => ({
    role: m.role,
    content: m.content,
  }));

  try {
    const result = await processChat(contextMessages);

    // Save AI response with action metadata
    const metadata =
      result.actions.length > 0
        ? JSON.stringify({ actions: result.actions })
        : '{}';
    createChatMessage('assistant', result.content, metadata);

    res.json({
      message: result.content,
      actions: result.actions,
    });
  } catch (error: any) {
    if (error.message?.includes('API key')) {
      return res.status(503).json({ error: error.message });
    }
    console.error('Chat error:', error);
    res.status(500).json({ error: 'Failed to process chat message' });
  }
});

// DELETE /api/chat/history
router.delete('/history', (_req, res) => {
  clearChatHistory();
  res.json({ success: true });
});

export default router;
