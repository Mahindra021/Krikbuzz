import { useEffect, useRef } from 'react';
import { useDispatch } from 'react-redux';
import { api } from '../services/api.js';
import {
  addChatMessage,
  addInningsSummary,
  applyBallEvent,
  applyCommentaryUpdate,
  setConnectionStatus,
  setLeaderboard,
  setRecoveredCount,
} from '../features/matches/matchSlice.js';

const SEQ_STORAGE_PREFIX = 'krikbuzz_last_seq_';

export function useMatchStream(matchId = 'demo', { onRefreshNeeded } = {}) {
  const dispatch = useDispatch();
  const lastSeqRef = useRef(0);
  const onRefreshRef = useRef(onRefreshNeeded);
  onRefreshRef.current = onRefreshNeeded;

  useEffect(() => {
    const saved = Number.parseInt(localStorage.getItem(`${SEQ_STORAGE_PREFIX}${matchId}`) || '0', 10);
    if (Number.isFinite(saved) && saved > 0) {
      lastSeqRef.current = saved;
    }

    let socket = null;
    let reconnectTimer = null;
    let recoveryClearTimer = null;
    let attempt = 0;
    let disposed = false;
    let wasDisconnected = false;
    let replayBatchCount = 0;
    let replayDebounce = null;

    const persistSeq = (seq) => {
      if (seq > lastSeqRef.current) {
        lastSeqRef.current = seq;
        try {
          localStorage.setItem(`${SEQ_STORAGE_PREFIX}${matchId}`, String(seq));
        } catch {
          // ignore
        }
      }
    };

    const scheduleRecoveryBanner = (count) => {
      if (count <= 0) return;
      dispatch(setRecoveredCount(count));
      if (recoveryClearTimer) clearTimeout(recoveryClearTimer);
      recoveryClearTimer = setTimeout(() => {
        if (!disposed) dispatch(setRecoveredCount(0));
      }, 6000);
    };

    const recoverGap = async (fromSeq) => {
      try {
        const res = await api.get(`/matches/${encodeURIComponent(matchId)}/balls?since=${fromSeq}`);
        const balls = res.data?.balls || [];
        for (const ball of balls) {
          dispatch(applyBallEvent(ball));
          persistSeq(ball.seq);
        }
        if (balls.length > 0) {
          scheduleRecoveryBanner(balls.length);
          onRefreshRef.current?.();
        }
      } catch {
        // Next reconnect retry will pick it up.
      }
    };

    const resolveWsBaseUrl = () => {
      const configured = (import.meta.env.VITE_WS_URL || '').trim().replace(/\/+$/, '');
      if (configured) {
        const wsOrigin = configured.replace(/^http/, 'ws');
        return wsOrigin.endsWith('/ws') ? wsOrigin : `${wsOrigin}/ws`;
      }
      const apiBase = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');
      if (apiBase && /^https?:\/\//i.test(apiBase)) {
        const origin = apiBase.replace(/\/api$/, '').replace(/^http/, 'ws');
        return `${origin}/ws`;
      }
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      return `${protocol}//${window.location.host}/ws`;
    };

    const connect = () => {
      if (disposed) return;

      const since = lastSeqRef.current > 0 ? `&since=${lastSeqRef.current}` : '';
      const wsUrl = `${resolveWsBaseUrl()}?matchId=${encodeURIComponent(matchId)}${since}`;

      dispatch(setConnectionStatus(wasDisconnected ? 'reconnecting' : 'connecting'));

      try {
        socket = new WebSocket(wsUrl);
      } catch {
        scheduleReconnect();
        return;
      }

      socket.onopen = () => {
        if (disposed) {
          socket.close();
          return;
        }
        attempt = 0;
        replayBatchCount = 0;
        dispatch(setConnectionStatus('live'));
      };

      socket.onmessage = (event) => {
        if (disposed) return;
        let msg;
        try {
          msg = JSON.parse(event.data);
        } catch {
          return;
        }

        switch (msg.type) {
          case 'ball': {
            const expectedNext = lastSeqRef.current + 1;
            if (lastSeqRef.current > 0 && msg.seq > expectedNext) {
              recoverGap(lastSeqRef.current);
            }
            if (msg.seq > lastSeqRef.current) {
              if (wasDisconnected) {
                replayBatchCount += 1;
                if (replayDebounce) clearTimeout(replayDebounce);
                replayDebounce = setTimeout(() => {
                  scheduleRecoveryBanner(replayBatchCount);
                  wasDisconnected = false;
                  replayBatchCount = 0;
                }, 400);
              }
              dispatch(applyBallEvent(msg));
              persistSeq(msg.seq);

              if (msg.overCompleted || msg.inningsCompleted || msg.matchCompleted || msg.isWicket) {
                onRefreshRef.current?.();
              }
            }
            break;
          }
          case 'commentary':
            dispatch(applyCommentaryUpdate(msg));
            break;
          case 'chat':
            if (msg.message) dispatch(addChatMessage(msg.message));
            break;
          case 'leaderboard':
            if (Array.isArray(msg.leaderboard)) {
              dispatch(setLeaderboard(msg.leaderboard));
            }
            break;
          case 'innings_summary':
            if (msg.summary) dispatch(addInningsSummary(msg.summary));
            break;
          case 'match_status':
            onRefreshRef.current?.();
            break;
          default:
            break;
        }
      };

      socket.onclose = () => {
        if (disposed) return;
        wasDisconnected = true;
        dispatch(setConnectionStatus('reconnecting'));
        scheduleReconnect();
      };

      socket.onerror = () => {
        if (disposed) return;
        socket?.close();
      };
    };

    const scheduleReconnect = () => {
      if (disposed || reconnectTimer) return;
      const base = Math.min(1000 * 2 ** attempt, 12000);
      const jitter = Math.floor(Math.random() * 400);
      attempt += 1;
      reconnectTimer = setTimeout(() => {
        reconnectTimer = null;
        connect();
      }, base + jitter);
    };

    const handleOnline = () => {
      if (!disposed) {
        wasDisconnected = true;
        if (reconnectTimer) {
          clearTimeout(reconnectTimer);
          reconnectTimer = null;
        }
        connect();
      }
    };

    const handleOffline = () => {
      if (!disposed) {
        wasDisconnected = true;
        dispatch(setConnectionStatus('offline'));
      }
    };

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    connect();

    return () => {
      disposed = true;
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (recoveryClearTimer) clearTimeout(recoveryClearTimer);
      if (replayDebounce) clearTimeout(replayDebounce);
      if (socket) {
        socket.onopen = null;
        socket.onmessage = null;
        socket.onclose = null;
        socket.onerror = null;
        socket.close();
      }
    };
  }, [dispatch, matchId]);
}
