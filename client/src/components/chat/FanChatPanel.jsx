import { useState, useRef, useEffect } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { Link } from 'react-router-dom';
import { MessageSquare, Send, ShieldCheck } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api.js';
import { addChatMessage } from '../../features/matches/matchSlice.js';

export default function FanChatPanel({ matchId = 'demo' }) {
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { chatMessages } = useSelector((state) => state.match);
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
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
          message: 'Slow down: maximum 5 messages every 10 seconds.',
        });
      } else {
        setFeedback({
          type: 'error',
          message: getApiErrorMessage(err, 'Unable to send message.'),
        });
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <section
      aria-label="Live fan chat"
      className="bg-surface border border-line rounded-lg flex flex-col overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-pitch" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-ink">Fan Zone Chat</h2>
        </div>
        <span
          className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-muted"
          title="Messages are screened automatically for abusive content"
        >
          <ShieldCheck className="w-3 h-3 text-win" aria-hidden="true" />
          Moderated
        </span>
      </div>

      <div className="h-64 overflow-y-auto px-4 py-3 space-y-2.5 bg-canvas/40">
        {chatMessages.length === 0 ? (
          <p className="text-xs text-ink-muted text-center py-8">
            No messages yet. Start the match conversation!
          </p>
        ) : (
          chatMessages.map((msg) => (
            <div key={msg.id} className="bg-surface border border-line rounded-md px-3 py-2">
              <div className="flex items-center justify-between gap-2 mb-0.5">
                <span className="text-xs font-semibold text-pitch-deep truncate">
                  {msg.senderName}
                </span>
                <span className="text-[10px] text-ink-muted tabular-nums shrink-0">
                  {new Date(msg.createdAt).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>
              <p className="text-xs text-ink break-words leading-snug">{msg.text}</p>
            </div>
          ))
        )}
        <div ref={bottomRef} />
      </div>

      <div className="p-3 border-t border-line space-y-2">
        {feedback && (
          <div
            role="alert"
            className={`text-xs px-2.5 py-1.5 rounded border ${
              feedback.type === 'moderation'
                ? 'bg-red-50 border-red-200 text-danger'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            {feedback.message}
          </div>
        )}

        {isAuthenticated ? (
          <form onSubmit={handleSend} className="flex gap-2">
            <input
              type="text"
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={400}
              placeholder="React to the match…"
              aria-label="Chat message"
              className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm rounded-md border border-line bg-surface focus:border-pitch focus:outline-none"
            />
            <button
              type="submit"
              disabled={sending || !text.trim()}
              aria-label="Send message"
              className="px-3 py-2 rounded-md bg-pitch text-white hover:bg-pitch-deep disabled:opacity-50 transition-colors inline-flex items-center justify-center shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        ) : (
          <div className="text-xs text-ink-muted flex items-center justify-between gap-2">
            <span>Sign in to join live chat.</span>
            <Link
              to="/login"
              className="px-2.5 py-1 rounded bg-pitch text-white font-semibold hover:bg-pitch-deep"
            >
              Log in
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
