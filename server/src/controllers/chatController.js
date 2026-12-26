import { ChatMessage } from '../models/ChatMessage.js';
import { Match } from '../models/Match.js';
import { chatMessageSchema } from '../validators/matchValidators.js';
import { chatRateLimiter } from '../services/chat/rateLimiter.js';
import { moderateChatMessage } from '../services/ai/moderationService.js';
import { wsHub } from '../websocket/wsHub.js';
import { AppError, asyncHandler } from '../middleware/errorHandler.js';

export const getChatHistory = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const limit = Math.min(Number.parseInt(req.query.limit, 10) || 50, 100);

  const messages = await ChatMessage.find({ matchId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  res.json({
    messages: messages.reverse().map((m) => ({
      id: m._id.toString(),
      matchId: m.matchId,
      userId: m.userId.toString(),
      senderName: m.senderName,
      text: m.text,
      moderationStatus: m.moderationStatus,
      createdAt: m.createdAt,
    })),
  });
});

export const postChatMessage = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const { text } = chatMessageSchema.parse(req.body);

  // Enforce rolling 5 messages per 10 seconds per user before AI moderation so spam cannot exhaust quota.
  const rateCheck = chatRateLimiter.check(req.user.id);
  if (!rateCheck.allowed) {
    res.set('Retry-After', String(Math.ceil(rateCheck.retryAfterMs / 1000)));
    throw new AppError(
      429,
      'Rate limit exceeded: maximum 5 chat messages per 10 seconds.',
      'CHAT_RATE_LIMITED',
    );
  }

  const match = await Match.findOne({ matchId }).select('matchId cycleId').lean();
  if (!match) {
    throw new AppError(404, 'Match not found', 'MATCH_NOT_FOUND');
  }

  const moderation = await moderateChatMessage(text);
  if (!moderation.allowed) {
    throw new AppError(
      422,
      moderation.reason || 'Message blocked by moderation.',
      'MODERATION_BLOCKED',
      { category: moderation.category, source: moderation.source },
    );
  }

  const saved = await ChatMessage.create({
    userId: req.user.id,
    matchId,
    cycleId: match.cycleId,
    senderName: req.user.name,
    text,
    moderationStatus: moderation.source === 'fallback' ? 'fallback_approved' : 'approved',
  });

  const payload = {
    id: saved._id.toString(),
    matchId: saved.matchId,
    userId: saved.userId.toString(),
    senderName: saved.senderName,
    text: saved.text,
    moderationStatus: saved.moderationStatus,
    createdAt: saved.createdAt,
  };

  wsHub.broadcast(matchId, {
    type: 'chat',
    matchId,
    message: payload,
  });

  res.status(201).json({ message: payload, remainingInWindow: rateCheck.remaining });
});
