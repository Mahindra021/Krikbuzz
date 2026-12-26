import mongoose from 'mongoose';

const matchSchema = new mongoose.Schema(
  {
    matchId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    cycleNumber: {
      type: Number,
      default: 1,
    },
    cycleId: {
      type: String,
      required: true,
    },
    format: {
      type: String,
      default: 'T20',
    },
    totalOvers: {
      type: Number,
      default: 20,
    },
    venue: {
      type: String,
      required: true,
    },
    isSimulated: {
      type: Boolean,
      default: true,
    },
    status: {
      type: String,
      enum: ['live', 'innings_break', 'completed'],
      default: 'live',
    },
    teams: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    currentInnings: {
      type: Number,
      enum: [1, 2],
      default: 1,
    },
    currentScore: {
      type: Number,
      default: 0,
    },
    wickets: {
      type: Number,
      default: 0,
    },
    legalBalls: {
      type: Number,
      default: 0,
    },
    target: {
      type: Number,
      default: null,
    },
    currentBatter: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    nonStriker: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    currentBowler: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    lastSeq: {
      type: Number,
      default: 0,
    },
    inningsState: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
    result: {
      type: String,
      default: null,
    },
    completedAt: {
      type: Date,
      default: null,
    },
    previousMatches: {
      type: [mongoose.Schema.Types.Mixed],
      default: [],
    },
  },
  { timestamps: true, minimize: false },
);

export const Match = mongoose.models.Match || mongoose.model('Match', matchSchema);
