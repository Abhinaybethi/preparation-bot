import { useState, useEffect } from 'react';
import { fetchQuizSession, submitAnswer } from '../api';

const LETTERS = ['A', 'B', 'C', 'D'];
const LS_KEY  = 'ssc_recap_bank'; // localStorage key

// ── Helpers ──────────────────────────────────────────────────────
function loadRecapBank() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
  catch { return []; }
}

function saveToRecapBank(entry) {
  const bank = loadRecapBank();
  // avoid duplicates by _id
  if (bank.find(e => e._id === entry._id)) return;
  bank.unshift(entry); // newest first
  localStorage.setItem(LS_KEY, JSON.stringify(bank));
}

// ── Review screen shown after quiz finishes ────────────────────
function ReviewScreen({ history, score, total, onStartNext }) {
  const [filter, setFilter] = useState('all');
  const pct   = Math.round((score.correct / total) * 100);
  const color = pct >= 70 ? 'var(--accent-green)' : pct >= 40 ? 'var(--accent-amber)' : 'var(--accent-red)';

  const filtered = history.filter(h =>
    filter === 'all'     ? true :
    filter === 'wrong'   ? !h.wasCorrect :
    h.wasCorrect
  );

  return (
    <div>
      {/* Score card */}
      <div className="card done-card">
        <div className="done-score" style={{
          background: `linear-gradient(135deg, ${color}, var(--accent-2))`,
          WebkitBackgroundClip: 'text', backgroundClip: 'text', WebkitTextFillColor: 'transparent',
        }}>
          {pct}%
        </div>
        <p className="done-label">You scored {score.correct} of {total} questions</p>
        <div className="done-breakdown">
          <div className="breakdown-item good"><div className="breakdown-num">{score.correct}</div><div className="breakdown-lbl">Correct</div></div>
          <div className="breakdown-item bad" ><div className="breakdown-num">{score.wrong}</div>  <div className="breakdown-lbl">Wrong</div></div>
        </div>
        {score.wrong > 0 && (
          <p style={{ fontSize: 13, color: 'var(--accent-amber)', marginBottom: 16 }}>
            🔁 {score.wrong} wrong question{score.wrong > 1 ? 's' : ''} will appear in your next session
          </p>
        )}
        <button className="next-btn" onClick={onStartNext}>
          Start Next Session →
        </button>
      </div>

      {/* Answer review */}
      <div className="card mt-16">
        <div className="card-header">
          <div className="card-title"><span className="icon icon-purple">📖</span>Answer Review</div>
          <div className="review-filter-group">
            {['all','correct','wrong'].map(f => (
              <button key={f} className={`filter-btn ${filter===f?'active':''} ${f}`} onClick={() => setFilter(f)}>
                {f==='all' ? `All (${total})` : f==='correct' ? `✅ ${score.correct}` : `❌ ${score.wrong}`}
              </button>
            ))}
          </div>
        </div>

        <div className="review-list">
          {filtered.map((h, idx) => (
            <div key={h.qIndex} className={`review-item ${h.wasCorrect ? 'review-correct' : 'review-wrong'}`} style={{ animationDelay: `${idx*0.04}s` }}>
              <div className="review-q-header">
                <span className="review-q-num">Q{h.qIndex + 1}</span>
                {h.isRetry && <span className="retry-badge">🔁 Retry</span>}
                <span className="question-category" style={{ margin: 0 }}>📌 {h.category}</span>
                <span className={`review-badge ${h.wasCorrect ? 'badge-correct' : 'badge-wrong'}`}>
                  {h.wasCorrect ? '✅ Correct' : '❌ Wrong'}
                </span>
              </div>
              <p className="review-q-text">{h.question}</p>
              <div className="review-options">
                {h.options.map((opt, i) => {
                  const isCor = i === h.correctIndex;
                  const isSel = i === h.selectedIndex;
                  return (
                    <div key={i} className={`review-opt ${isCor ? 'correct' : isSel ? 'wrong' : ''}`}>
                      <span className="option-letter">{LETTERS[i]}</span>
                      <span>{opt}</span>
                      {isCor           && <span className="opt-tag tag-correct">Correct answer</span>}
                      {isSel && !isCor && <span className="opt-tag tag-wrong">Your answer</span>}
                    </div>
                  );
                })}
              </div>
              {h.explanation && <div className="review-explanation">💡 {h.explanation}</div>}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ── Main Quiz component ───────────────────────────────────────────
export default function Quiz() {
  const [questions, setQuestions] = useState([]);
  const [current,   setCurrent]   = useState(0);
  const [feedback,  setFeedback]  = useState(null);
  const [loading,   setLoading]   = useState(true);
  const [error,     setError]     = useState(null);
  const [score,     setScore]     = useState({ correct: 0, wrong: 0 });
  const [history,   setHistory]   = useState([]); // session history
  const [done,      setDone]      = useState(false);

  const loadSession = () => {
    setLoading(true);
    setError(null);
    setDone(false);
    setCurrent(0);
    setFeedback(null);
    setScore({ correct: 0, wrong: 0 });
    setHistory([]);
    fetchQuizSession()
      .then(qs => { setQuestions(qs); speakQuestion(qs[0]); })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadSession(); }, []);

  const speakQuestion = (q) => {
    if (!q) return;
    window.speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(q.question);
    u.rate = 0.92;
    window.speechSynthesis.speak(u);
  };

  const handleAnswer = async (idx) => {
    if (feedback) return;
    try {
      const q      = questions[current];
      const result = await submitAnswer(q._id, idx);

      setFeedback({ ...result, selected: idx });
      setScore(s => ({
        correct: s.correct + (result.wasCorrect ? 1 : 0),
        wrong:   s.wrong   + (result.wasCorrect ? 0 : 1),
      }));

      const entry = {
        qIndex:        current,
        _id:           q._id,
        question:      q.question,
        options:       q.options,
        category:      q.category,
        selectedIndex: idx,
        correctIndex:  result.correctIndex,
        explanation:   result.explanation,
        wasCorrect:    result.wasCorrect,
        isRetry:       q.isRetry,
        answeredAt:    new Date().toISOString(),
      };

      setHistory(prev => [...prev, entry]);

      // ── Persist correct answers to localStorage recap bank ──
      if (result.wasCorrect) saveToRecapBank(entry);

      // TTS feedback
      const msg = result.wasCorrect
        ? 'Correct! ' + result.explanation
        : `Wrong. The correct answer is option ${LETTERS[result.correctIndex]}. ${result.explanation}`;
      const u = new SpeechSynthesisUtterance(msg);
      u.rate = 0.92;
      window.speechSynthesis.speak(u);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleNext = () => {
    const nextIdx = current + 1;
    if (nextIdx >= questions.length) {
      setDone(true);
      window.speechSynthesis.cancel();
    } else {
      setFeedback(null);
      setCurrent(nextIdx);
      speakQuestion(questions[nextIdx]);
    }
  };

  const getOptionClass = (idx) => {
    if (!feedback) return '';
    if (idx === feedback.correctIndex)                     return 'correct';
    if (idx === feedback.selected && !feedback.wasCorrect) return 'wrong';
    return '';
  };

  /* ── Render states ──────────────────────────────────────────── */
  if (loading) return (
    <div className="card">
      <div className="state-box">
        <div className="spinner" />
        <p>Building your session…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="card">
      <div className="state-box">
        <p style={{ color: 'var(--accent-red)' }}>⚠ {error}</p>
        <button className="next-btn" style={{ marginTop: 16 }} onClick={loadSession}>Retry</button>
      </div>
    </div>
  );

  if (done) return (
    <ReviewScreen
      history={history}
      score={score}
      total={questions.length}
      onStartNext={loadSession}
    />
  );

  if (!questions || questions.length === 0) return (
    <div className="card">
      <div className="state-box">
        <p>No questions found in this session.</p>
        <button className="next-btn" style={{ marginTop: 16 }} onClick={loadSession}>
          Refresh Session
        </button>
      </div>
    </div>
  );

  /* ── Active quiz ────────────────────────────────────────────── */
  const q = questions[current];

  return (
    <>
      <div className="quiz-progress">
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${(current / questions.length) * 100}%` }} />
        </div>
        <span className="progress-label">{current + 1} / {questions.length}</span>
      </div>

      <div className="question-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 14 }}>
          <div className="question-category">📌 {q.category}</div>
          {q.isRetry && <div className="retry-badge">🔁 Retry</div>}
        </div>
        <div className="question-text">{q.question}</div>
      </div>

      <div className="options-grid">
        {q.options.map((opt, i) => (
          <button
            key={i}
            id={`option-${i}`}
            className={`option-btn ${getOptionClass(i)}`}
            onClick={() => handleAnswer(i)}
            disabled={!!feedback}
          >
            <span className="option-letter">{LETTERS[i]}</span>
            {opt}
          </button>
        ))}
      </div>

      {feedback && (
        <>
          <div className={`feedback-banner mt-16 ${feedback.wasCorrect ? 'correct-fb' : 'wrong-fb'}`}>
            <span className="feedback-icon">{feedback.wasCorrect ? '✅' : '❌'}</span>
            <div className="feedback-content">
              <div className="feedback-title">
                {feedback.wasCorrect ? 'Correct!' : `Wrong — Answer: ${LETTERS[feedback.correctIndex]}`}
              </div>
              <div className="feedback-explanation">{feedback.explanation}</div>
            </div>
          </div>
          <button className="next-btn" onClick={handleNext}>
            {current + 1 < questions.length ? 'Next Question →' : 'See Results & Review'}
          </button>
        </>
      )}
    </>
  );
}
