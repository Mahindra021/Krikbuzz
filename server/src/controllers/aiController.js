import { askMatchSchema } from '../validators/matchValidators.js';
import { askTheMatch } from '../services/ai/askMatchService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const askMatch = asyncHandler(async (req, res) => {
  const { id: matchId } = req.params;
  const { question } = askMatchSchema.parse(req.body);
  const result = await askTheMatch({ matchId, question });
  res.json(result);
});
