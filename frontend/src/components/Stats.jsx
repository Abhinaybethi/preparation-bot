import { useState, useEffect } from 'react';
import { fetchStats, fetchWeakCategories } from '../api';

const CAT_COLORS = {
  national:      'var(--accent)',
  international: 'var(--accent-2)',
  schemes:       'var(--accent-green)',
  sports:        'var(--accent-amber)',
  awards:        '#f472b6',
};

export default function Stats() {
  const [stats, setStats]   = useState([]);
  const [weak, setWeak]     = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([fetchStats(), fetchWeakCategories()])
      .then(([s, w]) => { setStats(s); setWeak(w); })
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="card">
      <div className="state-box">
        <div className="spinner" />
        <p>Loading your stats…</p>
      </div>
    </div>
  );

  const totalAttempts = stats.reduce((sum, s) => sum + s.total, 0);
  const totalCorrect  = stats.reduce((sum, s) => sum + s.correct, 0);
  const overallPct    = totalAttempts ? Math.round((totalCorrect / totalAttempts) * 100) : 0;

  return (
    <>
      {/* Summary cards */}
      <div className="stats-grid">
        <div className="stat-card">
          <div className="stat-label">📊 Overall Accuracy</div>
          <div className="stat-value text-accent">{overallPct}%</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">📝 Total Attempts</div>
          <div className="stat-value">{totalAttempts}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">✅ Correct</div>
          <div className="stat-value text-green">{totalCorrect}</div>
        </div>
        <div className="stat-card">
          <div className="stat-label">❌ Wrong</div>
          <div className="stat-value text-red">{totalAttempts - totalCorrect}</div>
        </div>
      </div>

      {/* Category breakdown */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <span className="icon icon-purple">📈</span>
            Accuracy by Category
          </div>
        </div>
        {stats.length === 0
          ? <div className="state-box" style={{ padding: '24px 0' }}><p>No attempts yet — take the quiz first.</p></div>
          : stats.map(s => {
              const pct = Math.round(s.accuracy);
              const color = pct >= 70 ? 'var(--accent-green)' : pct >= 40 ? 'var(--accent-amber)' : 'var(--accent-red)';
              return (
                <div className="cat-row" key={s._id}>
                  <span className="cat-name">{s.category}</span>
                  <div className="cat-bar-wrap">
                    <div className="cat-bar-fill" style={{ width: `${pct}%`, background: CAT_COLORS[s.category] || 'var(--accent)' }} />
                  </div>
                  <span className="cat-accuracy" style={{ color }}>{pct}%</span>
                </div>
              );
            })
        }
      </div>

      {/* Weak categories */}
      {weak.length > 0 && (
        <div className="card mt-16">
          <div className="card-header">
            <div className="card-title">
              <span className="icon icon-amber">⚠️</span>
              Weak Areas (below 60%)
            </div>
          </div>
          {weak.map(w => (
            <div className="cat-row" key={w._id}>
              <span className="cat-name">{w.category}</span>
              <span style={{ fontSize: 12, color: 'var(--text-muted)' }}>{w.total} attempts</span>
              <span className="cat-accuracy text-red">{Math.round(w.accuracy)}%</span>
            </div>
          ))}
        </div>
      )}
    </>
  );
}
