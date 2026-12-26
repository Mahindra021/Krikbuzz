import mongoose from 'mongoose';

const ballSchema = new mongoose.Schema(
  {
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
    seq: {
      type: Number,
      required: true,
    },
    innings: {
      type: Number,
      enum: [1, 2],
      required: true,
    },
    over: {
      type: Number,
      required: true,
    },
    delivery: {
      type: Number,
      required: true,
    },
    ballLabel: {
      type: String,
      required: true,
    },
    batter: {
      id: String,
      name: String,
    },
    nonStriker: {
      id: String,
      name: String,
    },
    bowler: {
      id: String,
      name: String,
    },
    batterRuns: {
      type: Number,
      required: true,
      default: 0,
    },
    extras: {
      type: Number,
      required: true,
      default: 0,
    },
    extraType: {
      type: String,
      enum: [null, 'wide', 'noball'],
      default: null,
    },
    totalRuns: {
      type: Number,
      required: true,
      default: 0,
    },
    deliveryType: {
      type: String,
      enum: ['dot', 'single', 'double', 'triple', 'four', 'six', 'wide', 'noball', 'wicket'],
      required: true,
    },
    isLegal: {
      type: Boolean,
      required: true,
    },
    isWicket: {
      type: Boolean,
      default: false,
    },
    wicketDetails: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    overCompleted: {
      type: Boolean,
      default: false,
    },
    inningsCompleted: {
      type: Boolean,
      default: false,
    },
    matchCompleted: {
      type: Boolean,
      default: false,
    },
    scoreSnapshot: {
      type: mongoose.Schema.Types.Mixed,
      required: true,
    },
    commentary: {
      type: String,
      default: '',
    },
    commentaryStatus: {
      type: String,
      enum: ['pending', 'ai', 'fallback'],
      default: 'pending',
    },
    commentaryProvider: {
      type: String,
      default: 'deterministic',
    },
  },
  { timestamps: true },
);

ballSchema.index({ matchId: 1, seq: 1 }, { unique: true });
ballSchema.index({ matchId: 1, cycleId: 1, innings: 1, over: 1 });

export const Ball = mongoose.models.Ball || mongoose.model('Ball', ballSchema);
