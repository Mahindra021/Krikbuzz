import mongoose from 'mongoose';

const inningsSummarySchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      index: true,
    },
    cycleId: {
      type: String,
      required: true,
    },
    innings: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    battingTeam: {
      name: String,
      shortName: String,
    },
    totalRuns: Number,
    wickets: Number,
    displayOvers: String,
    runRate: Number,
    highlights: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      enum: ['ai', 'fallback'],
      default: 'fallback',
    },
    seq: Number,
  },
  { timestamps: true },
);

inningsSummarySchema.index({ matchId: 1, cycleId: 1, innings: 1 }, { unique: true });

export const InningsSummary =
  mongoose.models.InningsSummary || mongoose.model('InningsSummary', inningsSummarySchema);
