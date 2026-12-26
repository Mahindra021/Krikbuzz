import { signupSchema, loginSchema } from '../validators/authValidators.js';
import { signupUser, loginUser } from '../services/authService.js';
import { asyncHandler } from '../middleware/errorHandler.js';

export const signup = asyncHandler(async (req, res) => {
  const payload = signupSchema.parse(req.body);
  const result = await signupUser(payload);
  res.status(201).json(result);
});

export const login = asyncHandler(async (req, res) => {
  const payload = loginSchema.parse(req.body);
  const result = await loginUser(payload);
  res.status(200).json(result);
});

export const me = asyncHandler(async (req, res) => {
  res.json({ user: req.user });
});
