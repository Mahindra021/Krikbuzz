import { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Mic, MicOff, Trash2, RotateCcw } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api.js';

export default function AskMatchPanel({ matchId = 'demo', suggestedQuestions = [], tall = false }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [messages, setMessages] = useState([]);
  const [lastFailedQuestion, setLastFailedQuestion] = useState(null);
  const [error, setError] = useState(null);
  const scrollRef = useRef(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages.length, loading]);

  const submitQuestion = async (rawQ) => {
    const clean = (rawQ ?? question).trim();
    if (!clean || loading) return;

    setLoading(true);
    setError(null);
    setLastFailedQuestion(null);
    setMessages((prev) => [
      ...prev,
      { id: `u-${Date.now()}`, role: 'user', text: clean },
    ]);
    setQuestion('');

    try {
      const res = await api.post(`/matches/${encodeURIComponent(matchId)}/ask`, {
        question: clean,
      });
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.data.answer,
          seq: res.data.seq,
          source: res.data.source,
        },
      ]);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not answer your question right now.'));
      setLastFailedQuestion(clean);
    } finally {
      setLoading(false);
    }
  };

  const startVoiceInput = () => {
    const SpeechRec = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRec || listening) return;

    const recognition = new SpeechRec();
    recognition.lang = 'en-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    setListening(true);
    recognition.onresult = (event) => {
      const transcript = event.results?.[0]?.[0]?.transcript || '';
      if (transcript) setQuestion(transcript);
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  const sourceLabel = (source) => {
    if (source === 'ai') return 'Gemini AI · Verified Numbers';
    if (source === 'guardrail') return 'Scope Guardrail';
    if (source === 'mock') return 'Mock Provider · Verified Numbers';
    return 'Verified Match Stats';
  };

  return (
    <section
      aria-label="Ask the Match assistant"
      className="bg-surface border border-line rounded-xl shadow-card overflow-hidden flex flex-col"
    >
      <div className="px-4 py-3 bg-navy text-white flex items-center justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-7 h-7 rounded-lg bg-electric/25 border border-electric/40 inline-flex items-center justify-center shrink-0">
            <Sparkles className="w-4 h-4 text-gold" aria-hidden="true" />
          </span>
          <div className="min-w-0 leading-tight">
            <h2 className="font-display text-base font-bold uppercase tracking-wide">
              Ask the Match
            </h2>
            <p className="text-[10px] text-slate-300 truncate">
              Grounded strictly in persisted match statistics
            </p>
          </div>
        </div>

        {messages.length > 0 && (
          <button
            type="button"
            onClick={() => {
              setMessages([]);
              setError(null);
            }}
            aria-label="Clear conversation"
            className="p-1.5 rounded-md text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
            title="Clear conversation"
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        )}
      </div>

      {/* Conversation thread */}
      <div
        ref={scrollRef}
        className={`${
          tall ? 'h-[360px]' : 'h-64'
        } overflow-y-auto subtle-scrollbar p-4 space-y-3 bg-canvas/70`}
      >
        {messages.length === 0 && !loading ? (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 px-4">
            <Sparkles className="w-7 h-7 text-electric/70" aria-hidden="true" />
            <p className="text-sm font-bold text-navy">Your Cricket Intelligence Desk</p>
            <p className="text-xs text-ink-muted max-w-sm">
              Ask about top scorers, best bowlers, partnerships, chase targets, or recent overs.
              Answers never fabricate numbers.
            </p>
          </div>
        ) : (
          messages.map((m) =>
            m.role === 'user' ? (
              <div key={m.id} className="flex justify-end">
                <div className="max-w-[82%] bg-navy text-white text-xs sm:text-sm rounded-xl rounded-tr-sm px-3.5 py-2 shadow-sm">
                  {m.text}
                </div>
              </div>
            ) : (
              <div key={m.id} className="flex justify-start">
                <div className="max-w-[88%] bg-surface border border-line rounded-xl rounded-tl-sm px-3.5 py-2.5 shadow-sm space-y-1">
                  <p className="text-xs sm:text-sm text-ink leading-relaxed">{m.text}</p>
                  <div className="flex flex-wrap items-center gap-2 text-[10px] text-ink-muted tabular-nums">
                    <span className="font-semibold text-electric">{sourceLabel(m.source)}</span>
                    {m.seq !== undefined && <span>· Data seq #{m.seq}</span>}
                  </div>
                </div>
              </div>
            ),
          )
        )}

        {loading && (
          <div className="flex justify-start">
            <div className="bg-surface border border-line rounded-xl rounded-tl-sm px-3.5 py-2 text-xs text-ink-muted animate-pulse">
              Verifying stored match data…
            </div>
          </div>
        )}

        {error && (
          <div
            role="alert"
            className="text-xs text-danger bg-red-50 border border-red-200 rounded-lg p-2.5 flex items-center justify-between gap-2"
          >
            <span>{error}</span>
            {lastFailedQuestion && (
              <button
                type="button"
                onClick={() => submitQuestion(lastFailedQuestion)}
                className="inline-flex items-center gap-1 font-bold underline shrink-0"
              >
                <RotateCcw className="w-3 h-3" />
                Retry
              </button>
            )}
          </div>
        )}
      </div>

      {/* Suggested prompts & input composer */}
      <div className="p-3.5 bg-surface border-t border-line space-y-2.5">
        {suggestedQuestions.length > 0 && (
          <div className="flex gap-1.5 overflow-x-auto subtle-scrollbar pb-1">
            {suggestedQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                disabled={loading}
                className="shrink-0 text-[11px] font-medium px-2.5 py-1 rounded-full border border-line bg-canvas text-navy hover:bg-electric-soft hover:border-electric/40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            maxLength={300}
            placeholder="Ask about score, bowler, partnership…"
            aria-label="Ask a question about this match"
            className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm rounded-lg border border-line bg-canvas/50 focus:bg-surface focus:border-electric transition-colors"
          />
          {speechSupported && (
            <button
              type="button"
              onClick={startVoiceInput}
              aria-label={listening ? 'Listening for voice question' : 'Ask with voice'}
              title={listening ? 'Listening…' : 'Speak your question'}
              className={`px-2.5 py-2 rounded-lg border transition-colors shrink-0 ${
                listening
                  ? 'border-live bg-red-50 text-live'
                  : 'border-line text-ink-muted hover:bg-canvas'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Submit match question"
            className="px-3.5 py-2 rounded-lg bg-electric text-white hover:bg-blue-700 disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </section>
  );
}
