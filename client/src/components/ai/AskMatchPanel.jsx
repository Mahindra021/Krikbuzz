import { useState } from 'react';
import { Sparkles, Send, Mic, MicOff } from 'lucide-react';
import { api, getApiErrorMessage } from '../../services/api.js';

export default function AskMatchPanel({ matchId = 'demo', suggestedQuestions = [] }) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [listening, setListening] = useState(false);
  const [history, setHistory] = useState([]);
  const [error, setError] = useState(null);

  const speechSupported =
    typeof window !== 'undefined' &&
    Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);

  const submitQuestion = async (rawQ) => {
    const clean = (rawQ ?? question).trim();
    if (!clean || loading) return;

    setLoading(true);
    setError(null);
    try {
      const res = await api.post(`/matches/${encodeURIComponent(matchId)}/ask`, {
        question: clean,
      });
      setHistory((prev) => [
        {
          id: `${Date.now()}`,
          question: clean,
          answer: res.data.answer,
          seq: res.data.seq,
          source: res.data.source,
        },
        ...prev,
      ].slice(0, 6));
      setQuestion('');
    } catch (err) {
      setError(getApiErrorMessage(err, 'Could not answer your question right now.'));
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
      if (transcript) {
        setQuestion(transcript);
      }
    };
    recognition.onerror = () => setListening(false);
    recognition.onend = () => setListening(false);
    recognition.start();
  };

  return (
    <section
      aria-label="Ask the Match assistant"
      className="bg-surface border border-line rounded-lg overflow-hidden"
    >
      <div className="px-4 py-3 border-b border-line flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-pitch" aria-hidden="true" />
          <h2 className="font-display font-bold text-sm text-ink">Ask the Match</h2>
        </div>
        <span className="text-[10px] font-medium text-ink-muted bg-slate-100 px-1.5 py-0.5 rounded">
          Grounded in live data
        </span>
      </div>

      <div className="p-4 space-y-3">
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
            placeholder="Ask about score, top scorer, bowler…"
            aria-label="Ask a question about this match"
            className="flex-1 min-w-0 px-3 py-2 text-xs sm:text-sm rounded-md border border-line bg-surface focus:border-pitch focus:outline-none"
          />
          {speechSupported && (
            <button
              type="button"
              onClick={startVoiceInput}
              aria-label={listening ? 'Listening for voice question' : 'Ask with voice'}
              className={`px-2.5 py-2 rounded-md border transition-colors shrink-0 ${
                listening
                  ? 'border-live bg-red-50 text-live'
                  : 'border-line text-ink-muted hover:bg-slate-50'
              }`}
            >
              {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>
          )}
          <button
            type="submit"
            disabled={loading || !question.trim()}
            aria-label="Submit match question"
            className="px-3 py-2 rounded-md bg-pitch text-white hover:bg-pitch-deep disabled:opacity-50 transition-colors shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>

        {suggestedQuestions.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {suggestedQuestions.slice(0, 4).map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => submitQuestion(q)}
                disabled={loading}
                className="text-[11px] px-2.5 py-1 rounded border border-line bg-slate-50 text-ink hover:bg-pitch-soft hover:border-pitch/40 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}

        {error && (
          <div role="alert" className="text-xs text-danger bg-red-50 border border-red-200 rounded p-2">
            {error}
          </div>
        )}

        {loading && (
          <div className="text-xs text-ink-muted animate-pulse py-2">
            Checking stored match statistics…
          </div>
        )}

        {history.length > 0 && (
          <div className="space-y-2 pt-2 border-t border-line max-h-60 overflow-y-auto">
            {history.map((item) => (
              <div key={item.id} className="bg-slate-50 border border-line rounded-md p-2.5 space-y-1">
                <div className="text-[11px] font-semibold text-ink-muted">{item.question}</div>
                <div className="text-xs text-ink leading-snug">{item.answer}</div>
                <div className="text-[10px] text-ink-muted tabular-nums">
                  Snapshot seq #{item.seq} · {item.source === 'ai' ? 'AI phrased' : item.source === 'guardrail' ? 'Guardrail' : 'Verified stats'}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
