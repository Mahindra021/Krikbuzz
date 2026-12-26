import mongoose from 'mongoose';
import { PREDICTION_BUCKETS } from '../constants/cricket.js';

const predictionSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    userName: {
      type: String,
      required: true,
      trim: true,
    },
    matchId: {
      type: String,
      required: true,
      index: true,
    },
    cycleId: {
      type: String,
      required: true,
      index: true,
    },
    innings: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    over: {
      type: Number,
      required: true,
      min: 1,
      max: 20,
    },
    bucket: {
      type: String,
      enum: PREDICTION_BUCKETS,
      required: true,
    },
    status: {
      type: String,
      enum: ['pending', 'settled', 'void'],
      default: 'pending',
      index: true,
    },
    actualRuns: {
      type: Number,
      default: null,
    },
    actualBucket: {
      type: String,
      enum: [...PREDICTION_BUCKETS, null],
      default: null,
    },
    points: {
      type: Number,
      default: 0,
    },
    settledAt: {
      type: Date,
      default: null,
    },
  },
  { timestamps: true },
);

predictionSchema.index(
  { userId: 1, matchId: 1, cycleId: 1, innings: 1, over: 1 },
  { unique: true },
);
predictionSchema.index({ matchId: 1, cycleId: 1, innings: 1, over: 1, status: 1 });

export const Prediction =
  mongoose.models.Prediction || mongoose.model('Prediction', predictionSchema);
