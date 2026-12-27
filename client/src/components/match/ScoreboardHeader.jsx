import { useState, useEffect, useRef } from 'react';
import { Radio, MapPin, ChevronDown, ChevronUp } from 'lucide-react';
import TeamCrest from '../common/TeamCrest.jsx';
import StadiumArtwork from '../common/StadiumArtwork.jsx';
import { getTeamIdentity } from '../../utils/teamIdentity.js';

export default function ScoreboardHeader({ scoreboard, latestBall = null }) {
  const [pulseScore, setPulseScore] = useState(false);
  const [flashBanner, setFlashBanner] = useState(null);
  const [showMeta, setShowMeta] = useState(false);
  const prevSeqRef = useRef(scoreboard?.lastSeq || 0);
  const prevFlashSeqRef = useRef(latestBall?.seq || 0);
  const mountedRef = useRef(false);

  useEffect(() => {
    const nextSeq = scoreboard?.lastSeq || 0;
    if (nextSeq > prevSeqRef.current && prevSeqRef.current > 0) {
      setPulseScore(true);
      const t = setTimeout(() => setPulseScore(false), 700);
      prevSeqRef.current = nextSeq;
      return () => clearTimeout(t);
    }
    prevSeqRef.current = nextSeq;
    return undefined;
  }, [scoreboard?.lastSeq]);

  useEffect(() => {
    const seq = latestBall?.seq || 0;
    if (!mountedRef.current) {
      mountedRef.current = true;
      prevFlashSeqRef.current = seq;
      return undefined;
    }
    // Never replay boundary/wicket flash banners for historical or replayed balls on mount.
    if (!seq || seq <= prevFlashSeqRef.current) {
      if (seq > prevFlashSeqRef.current) prevFlashSeqRef.current = seq;
      return undefined;
    }
    prevFlashSeqRef.current = seq;

    let banner = null;
    if (latestBall.isWicket) {
      banner = { label: 'WICKET', tone: 'bg-live text-white', detail: latestBall.batter?.name };
    } else if (latestBall.deliveryType === 'six') {
      banner = { label: 'SIX! +6', tone: 'bg-gold text-navy', detail: latestBall.batter?.name };
    } else if (latestBall.deliveryType === 'four') {
      banner = { label: 'FOUR! +4', tone: 'bg-stadium text-white', detail: latestBall.batter?.name };
    }
    if (!banner) return undefined;
    setFlashBanner(banner);
    const t = setTimeout(() => setFlashBanner(null), 2600);
    return () => clearTimeout(t);
  }, [latestBall?.seq, latestBall?.isWicket, latestBall?.deliveryType, latestBall?.batter?.name, latestBall]);

  if (!scoreboard) {
    return (
      <div className="broadcast-grid text-white rounded-xl p-6 border border-navy-line shadow-broadcast animate-pulse">
        <div className="h-4 w-44 bg-white/15 rounded mb-4" />
        <div className="flex items-center gap-4 mb-3">
          <div className="w-12 h-12 rounded-full bg-white/15" />
          <div className="h-12 w-48 bg-white/20 rounded" />
        </div>
        <div className="h-4 w-72 bg-white/10 rounded" />
      </div>
    );
  }

  const isCompleted = scoreboard.status === 'completed';
  const battingId = getTeamIdentity(scoreboard.battingTeam);
  const bowlingId = getTeamIdentity(scoreboard.bowlingTeam);
  const maxBalls = (scoreboard.totalOvers || 20) * 6;
  const oversPct = Math.min(100, Math.round(((scoreboard.legalBalls || 0) / maxBalls) * 100));
  const chasePct =
    scoreboard.currentInnings === 2 && scoreboard.target
      ? Math.min(100, Math.round(((scoreboard.score || 0) / scoreboard.target) * 100))
      : null;

  return (
    <section
      aria-label="Live broadcast scoreboard"
      className="relative broadcast-grid text-white rounded-xl border border-navy-line shadow-broadcast overflow-hidden"
    >
      <StadiumArtwork className="absolute inset-0 w-full h-full opacity-55" />

      {/* Top team accent strip */}
      <div
        className="relative h-1 w-full"
        style={{
          background: `linear-gradient(90deg, ${battingId.primary} 0%, ${battingId.primary} 55%, ${bowlingId.primary} 55%, ${bowlingId.primary} 100%)`,
        }}
        aria-hidden="true"
      />

      {/* Broadcast status bar */}
      <div className="relative px-4 sm:px-6 py-2.5 bg-navy-deep/65 border-b border-white/10 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-2.5 min-w-0">
          {!isCompleted ? (
            <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-live/95 text-white font-bold tracking-wider uppercase text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" aria-hidden="true" />
              Live T20
            </span>
          ) : (
            <span className="inline-flex items-center px-2 py-0.5 rounded bg-gold text-navy font-bold tracking-wider uppercase text-[10px]">
              Result
            </span>
          )}
          <span className="inline-flex items-center gap-1 text-slate-300 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" aria-hidden="true" />
            {scoreboard.venue}
          </span>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-white/10 text-[11px] font-medium text-slate-200 border border-white/10">
            <Radio className="w-3 h-3 text-gold" aria-hidden="true" />
            Simulated Match
          </span>
          <button
            type="button"
            onClick={() => setShowMeta((v) => !v)}
            className="inline-flex items-center gap-0.5 text-[11px] text-slate-400 hover:text-white transition-colors"
            aria-expanded={showMeta}
          >
            <span>Info</span>
            {showMeta ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>
      </div>

      {/* Main broadcast score & matchup */}
      <div className="relative p-4 sm:p-6 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <div className="flex items-center gap-3 min-w-0">
              <TeamCrest team={scoreboard.battingTeam} size={50} />
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-display text-xl sm:text-2xl font-bold uppercase tracking-wide text-white truncate">
                    {battingId.name}
                  </span>
                  <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-gold/20 text-gold border border-gold/30">
                    Batting
                  </span>
                </div>
                <div className="flex items-center gap-2 mt-0.5 text-xs text-slate-300">
                  <TeamCrest team={scoreboard.bowlingTeam} size={18} />
                  <span>vs {bowlingId.name}</span>
                  <span className="text-white/30">•</span>
                  <span>Innings {scoreboard.currentInnings}/2</span>
                </div>
              </div>
            </div>

            {flashBanner && (
              <div
                className={`px-3 py-1 rounded-md font-display font-extrabold text-sm tracking-wider uppercase shadow-md animate-event-flash ${flashBanner.tone}`}
                role="status"
                aria-live="polite"
              >
                {flashBanner.label}
                {flashBanner.detail ? ` · ${flashBanner.detail.split(' ')[0]}` : ''}
              </div>
            )}
          </div>

          <div className="flex items-baseline gap-4 flex-wrap">
            <span
              className={`font-display-num text-5xl sm:text-6xl font-extrabold leading-none tracking-tight text-white transition-colors ${
                pulseScore ? 'animate-score-pulse' : ''
              }`}
            >
              {scoreboard.score}
              <span className="text-slate-400 font-bold">/</span>
              {scoreboard.wickets}
            </span>
            <div className="flex flex-col">
              <span className="font-display-num text-2xl font-bold text-slate-200 leading-none">
                {scoreboard.displayOvers}
                <span className="text-base text-slate-400 font-semibold ml-1">
                  / {scoreboard.totalOvers || 20} ov
                </span>
              </span>
              <span className="text-xs text-slate-400 mt-1 tabular-nums">
                {Math.max(0, 10 - (scoreboard.wickets || 0))} wkts in hand •{' '}
                {scoreboard.remainingBalls ?? Math.max(0, maxBalls - (scoreboard.legalBalls || 0))}{' '}
                balls left
              </span>
            </div>
          </div>

          {/* Metrics row tailored to current innings */}
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-xs sm:text-sm tabular-nums">
            <div>
              <span className="text-slate-400 mr-1.5">CRR</span>
              <span className="font-bold text-white">{Number(scoreboard.runRate || 0).toFixed(2)}</span>
            </div>

            {scoreboard.currentInnings === 2 && scoreboard.target !== null && (
              <>
                <div className="h-3.5 w-px bg-white/15 hidden sm:block" aria-hidden="true" />
                <div>
                  <span className="text-slate-400 mr-1.5">Target</span>
                  <span className="font-bold text-gold">{scoreboard.target}</span>
                </div>
                {!isCompleted && scoreboard.requiredRunRate !== null && (
                  <>
                    <div className="h-3.5 w-px bg-white/15 hidden sm:block" aria-hidden="true" />
                    <div>
                      <span className="text-slate-400 mr-1.5">RRR</span>
                      <span className="font-bold text-white">
                        {Number(scoreboard.requiredRunRate).toFixed(2)}
                      </span>
                    </div>
                  </>
                )}
              </>
            )}

            <div className="h-3.5 w-px bg-white/15 hidden sm:block" aria-hidden="true" />
            <div>
              <span className="text-slate-400 mr-1.5">Partnership</span>
              <span className="font-semibold text-white">
                {scoreboard.partnership?.runs || 0}{' '}
                <span className="text-slate-400">({scoreboard.partnership?.balls || 0})</span>
              </span>
            </div>
          </div>

          {/* Prominent Chase Equation or Result or Innings Progress */}
          {isCompleted && scoreboard.result ? (
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-md bg-gold/15 border border-gold/40 text-gold text-sm font-bold">
              {scoreboard.result}
            </div>
          ) : scoreboard.currentInnings === 2 && scoreboard.runsRequired !== null ? (
            <div className="space-y-1.5 max-w-md">
              <p className="text-sm font-semibold text-gold tabular-nums">
                {battingId.shortName} need {scoreboard.runsRequired} run
                {scoreboard.runsRequired === 1 ? '' : 's'} from {scoreboard.remainingBalls} ball
                {scoreboard.remainingBalls === 1 ? '' : 's'}
              </p>
              <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gold transition-all duration-500"
                  style={{ width: `${chasePct || 0}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-1 max-w-md">
              <div className="flex justify-between text-[11px] text-slate-400 tabular-nums">
                <span>Innings Progress</span>
                <span>{oversPct}% completed</span>
              </div>
              <div className="h-1.5 rounded-full bg-white/10 overflow-hidden">
                <div
                  className="h-full rounded-full bg-stadium transition-all duration-500"
                  style={{ width: `${oversPct}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Crease & Bowler cards */}
        <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
          <div className="bg-navy-deep/65 backdrop-blur-sm border border-white/10 rounded-lg p-3.5 space-y-2">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400">
              <span>At the crease</span>
              <span>R (B) · SR</span>
            </div>
            {scoreboard.currentBatter && (
              <div className="flex items-center justify-between gap-2 text-sm">
                <span className="font-semibold text-white truncate">
                  {scoreboard.currentBatter.name}
                  <span className="text-gold ml-1" title="On strike">
                    *
                  </span>
                </span>
                <span className="tabular-nums shrink-0 font-bold text-white">
                  {scoreboard.currentBatter.runs}{' '}
                  <span className="text-slate-400 font-normal text-xs">
                    ({scoreboard.currentBatter.balls})
                  </span>
                  <span className="text-emerald-300 text-[11px] font-medium ml-2">
                    {Number(scoreboard.currentBatter.strikeRate || 0).toFixed(0)}
                  </span>
                </span>
              </div>
            )}
            {scoreboard.nonStriker && (
              <div className="flex items-center justify-between gap-2 text-sm text-slate-300">
                <span className="truncate">{scoreboard.nonStriker.name}</span>
                <span className="tabular-nums shrink-0">
                  {scoreboard.nonStriker.runs}{' '}
                  <span className="text-slate-400 text-xs">
                    ({scoreboard.nonStriker.balls})
                  </span>
                  <span className="text-slate-400 text-[11px] ml-2">
                    {Number(scoreboard.nonStriker.strikeRate || 0).toFixed(0)}
                  </span>
                </span>
              </div>
            )}
          </div>

          <div className="bg-navy-deep/65 backdrop-blur-sm border border-white/10 rounded-lg p-3.5">
            <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
              <span>Current bowler</span>
              <span>Extras: {scoreboard.extras?.total || 0}</span>
            </div>
            {scoreboard.currentBowler ? (
              <div className="flex items-center justify-between gap-3">
                <span className="text-sm font-semibold text-white truncate">
                  {scoreboard.currentBowler.name}
                </span>
                <div className="text-right tabular-nums shrink-0">
                  <span className="text-sm font-bold text-gold">
                    {scoreboard.currentBowler.wickets}/{scoreboard.currentBowler.runsConceded}
                  </span>
                  <span className="text-xs text-slate-400 ml-2">
                    {scoreboard.currentBowler.overs} ov · E{' '}
                    {Number(scoreboard.currentBowler.economy || 0).toFixed(1)}
                  </span>
                </div>
              </div>
            ) : (
              <p className="text-xs text-slate-400">Waiting for bowler assignment</p>
            )}
          </div>
        </div>
      </div>

      {/* Collapsible technical metadata */}
      {showMeta && (
        <div className="relative px-4 sm:px-6 py-2 bg-navy-deep/90 border-t border-white/10 flex flex-wrap gap-x-5 gap-y-1 text-[11px] text-slate-400 tabular-nums">
          <span>Match ID: {scoreboard.matchId}</span>
          <span>Cycle: #{scoreboard.cycleNumber || 1}</span>
          <span>Sequence: #{scoreboard.lastSeq || 0}</span>
          <span>
            Extras breakdown: wd {scoreboard.extras?.wides || 0}, nb {scoreboard.extras?.noBalls || 0}
          </span>
        </div>
      )}
    </section>
  );
}
