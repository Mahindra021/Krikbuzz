import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ShieldCheck, ArrowDown } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api.js';
import { addChatMessage } from '../../features/matches/matchSlice.js';
import Avatar from '../common/Avatar.jsx';

export default function FanChatPanel({ matchId = 'demo', tall = false }) {
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { chatMessages, connectionStatus } = useSelector((state) => state.match);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [unreadBelow, setUnreadBelow] = useState(0);
  const scrollBoxRef = useRef(null);
  const nearBottomRef = useRef(true);
  const prevLengthRef = useRef(chatMessages.length);

  const handleScroll = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    const isNear = distanceFromBottom < 80;
    nearBottomRef.current = isNear;
    if (isNear) setUnreadBelow(0);
  };

  const scrollToBottom = () => {
    const el = scrollBoxRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
    setUnreadBelow(0);
    nearBottomRef.current = true;
  };

  useEffect(() => {
    const added = chatMessages.length - prevLengthRef.current;
    prevLengthRef.current = chatMessages.length;
    if (added <= 0) return;

    if (nearBottomRef.current) {
      const el = scrollBoxRef.current;
      if (el) el.scrollTop = el.scrollHeight;
    } else {
      setUnreadBelow((prev) => prev + added);
    }
  }, [chatMessages.length]);

  const handleSend = async (e) => {
    e.preventDefault();
    const clean = text.trim();
    if (!clean || !isAuthenticated || sending) return;

    setSending(true);
    setFeedback(null);
    try {
      const res = await api.post(`/matches/${encodeURIComponent(matchId)}/chat`, { text: clean });
      if (res.data?.message) {
        nearBottomRef.current = true;
        dispatch(addChatMessage(res.data.message));
      }
      setText('');
    } catch (err) {
      const status = err?.response?.status;
      if (status === 422) {
        setFeedback({
          type: 'moderation',
          message: getApiErrorMessage(err, 'Message blocked by AI moderation.'),
        });
      } else if (status === 429) {
        setFeedback({
          type: 'rate_limit',
          message: 'Rate limit reached: maximum 5 messages every 10 seconds.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: getApiErrorMessage(err, 'Unable to send message right now.'),
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Live fan chat"
      className="bg-surface border border-line rounded-xl shadow-card flex flex-col overflow-hidden"
    >
      <div className="px-4 py-3 bg-navy text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-gold" aria-hidden="true" />
          <h2 className="font-display text-base font-bold uppercase tracking-wide">
            Fan Zone Chat
          </h2>
        </div>
        <span
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300 bg-emerald-500/15 border border-emerald-400/25 px-2 py-0.5 rounded-full"
          title="Every message is screened by AI moderation before broadcasting"
        >
          <ShieldCheck className="w-3 h-3" aria-hidden="true" />
          AI Moderated
        </span>
      </div>

      <div className="relative">
        <div
          ref={scrollBoxRef}
          onScroll={handleScroll}
          className={`${
            tall ? 'h-[420px]' : 'h-72'
          } overflow-y-auto subtle-scrollbar px-3.5 py-3 space-y-2.5 bg-canvas/70`}
        >
          {chatMessages.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center px-4">
              <MessageSquare className="w-7 h-7 text-slate-300 mb-2" aria-hidden="true" />
              <p className="text-sm font-semibold text-navy">Quiet in the stands</p>
              <p className="text-xs text-ink-muted mt-0.5">
                Start the conversation — respectful banter and match reactions welcome.
              </p>
            </div>
          ) : (
            chatMessages.map((msg) => {
              const isMine = user && msg.userId === user.id;
              return (
                <div
                  key={msg.id}
                  className={`flex items-start gap-2 ${isMine ? 'flex-row-reverse' : ''}`}
                >
                  <Avatar name={msg.senderName} size="sm" highlight={isMine} />
                  <div
                    className={`max-w-[78%] rounded-xl px-3 py-2 border shadow-sm ${
                      isMine
                        ? 'bg-stadium text-white border-stadium rounded-tr-sm'
                        : 'bg-surface text-ink border-line rounded-tl-sm'
                    }`}
                  >
                    <div
                      className={`flex items-center gap-2 mb-0.5 text-[10px] ${
                        isMine ? 'text-emerald-100 justify-end' : 'text-ink-muted'
                      }`}
                    >
                      <span className="font-bold truncate">
                        {isMine ? 'You' : msg.senderName}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {new Date(msg.createdAt).toLocaleTimeString([], {
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </span>
                    </div>
                    <p className="text-xs leading-snug break-words">{msg.text}</p>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {unreadBelow > 0 && (
          <button
            type="button"
            onClick={scrollToBottom}
            className="absolute bottom-2.5 left-1/2 -translate-x-1/2 inline-flex items-center gap-1 px-3 py-1 rounded-full bg-navy text-white text-[11px] font-bold shadow-md hover:bg-navy-soft animate-event-flash"
          >
            <ArrowDown className="w-3 h-3" />
            {unreadBelow} new message{unreadBelow === 1 ? '' : 's'}
          </button>
        )}
      </div>

      <div className="p-3 bg-surface border-t border-line space-y-2">
        {feedback && (
          <div
            role="alert"
            className={`text-xs font-medium px-3 py-2 rounded-lg border ${
              feedback.type === 'moderation'
                ? 'bg-red-50 border-red-200 text-danger'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {isAuthenticated ? (
          <form onSubmit={handleSend} className="space-y-1.5">
            <div className="flex gap-2">
              <input
                type="text"
                value={text}
                onChange={(e) => setText(e.target.value)}
                maxLength={400}
                placeholder="React to the match…"
                aria-label="Chat message"
                className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm rounded-lg border border-line bg-canvas/50 focus:bg-surface focus:border-stadium transition-colors"
              />
              <button
                type="submit"
                disabled={sending || !text.trim()}
                aria-label="Send message"
                className="px-3.5 py-2 rounded-lg bg-stadium text-white hover:bg-stadium-deep disabled:opacity-50 transition-colors inline-flex items-center justify-center shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </div>
            <div className="flex items-center justify-between text-[10px] text-ink-muted px-0.5 tabular-nums">
              <span>
                {connectionStatus === 'live' ? 'Connected live' : 'Syncing stream…'} · Max 5 msgs /
                10s
              </span>
              <span>{text.length}/400</span>
            </div>
          </form>
        ) : (
          <div className="flex items-center justify-between gap-2 text-xs text-ink-muted">
            <span>Sign in to post in Fan Zone.</span>
            <div className="flex items-center gap-1.5 shrink-0">
              <Link
                to="/login"
                className="px-2.5 py-1.5 rounded-md border border-line font-semibold text-navy hover:bg-canvas"
              >
                Log in
              </Link>
              <Link
                to="/signup"
                className="px-2.5 py-1.5 rounded-md bg-stadium text-white font-semibold hover:bg-stadium-deep"
              >
                Join
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
