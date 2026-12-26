import { Router } from 'express';
import {
  getMatchBalls,
  getMatchDetail,
  listMatches,
  simulateBall,
} from '../controllers/matchController.js';
import {
  fetchLeaderboard,
  fetchMyPredictions,
  submitPrediction,
} from '../controllers/predictionController.js';
import { getChatHistory, postChatMessage } from '../controllers/chatController.js';
import { askMatch } from '../controllers/aiController.js';
import { authenticate, optionalAuth, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listMatches);
router.get('/:id', getMatchDetail);
router.get('/:id/balls', getMatchBalls);

router.post('/:id/predictions', authenticate, submitPrediction);
router.get('/:id/predictions/me', authenticate, fetchMyPredictions);
router.get('/:id/leaderboard', optionalAuth, fetchLeaderboard);

router.get('/:id/chat', getChatHistory);
router.post('/:id/chat', authenticate, postChatMessage);

router.post('/:id/ask', askMatch);

router.post('/:id/simulate', authenticate, requireRole('admin'), simulateBall);

export default router;
