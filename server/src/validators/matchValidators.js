import { z } from 'zod';
import { PREDICTION_BUCKETS } from '../constants/cricket.js';

export const predictionSchema = z.object({
  innings: z.coerce.number().int().min(1).max(2),
  over: z.coerce.number().int().min(1).max(20),
  bucket: z.enum(PREDICTION_BUCKETS, {
    errorMap: () => ({ message: 'Bucket must be one of: 0-5, 6-10, 11+' }),
  }),
});

export const chatMessageSchema = z.object({
  text: z
    .string({ required_error: 'Message text is required' })
    .trim()
    .min(1, 'Message cannot be empty')
    .max(400, 'Message cannot exceed 400 characters'),
});

export const askMatchSchema = z.object({
  question: z
    .string({ required_error: 'Question is required' })
    .trim()
    .min(2, 'Please ask a slightly longer question')
    .max(300, 'Question cannot exceed 300 characters'),
});

export const simulateSchema = z
  .object({
    outcome: z
      .enum(['dot', 'single', 'double', 'triple', 'four', 'six', 'wide', 'noball', 'wicket'])
      .optional(),
  })
  .optional();
