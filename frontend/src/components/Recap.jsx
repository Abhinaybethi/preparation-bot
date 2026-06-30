import { useState, useEffect } from 'react';
import { fetchRecap } from '../api';

const LETTERS = ['A', 'B', 'C', 'D'];
const LS_KEY  = 'ssc_recap_bank';

const CAT_COLORS = {
  national:      'var(--accent)',
  international: 'var(--accent-2)',
  schemes:       'var(--accent-green)',
  sports:        'var(--accent-amber)',
  awards:        '#f472b6',
};

function loadLocalBank() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) || '[]'); }
  catch { return []; }
}

export default function Recap() {
  const [items,    setItems]   = useState([]);
  const [loading,  setLoading] = useState(true);
  const [search,   setSearch]  = useState('');
  const [catFilter, setCat]    = useState('all');
  const [expanded, setExpanded] = useState(null);

  useEffect(() => {
    // Merge localStorage bank + DB recap, deduplicate by _id
    fetchRecap()
      .then(dbItems => {
        const local    = loadLocalBank();
        const localIds = new Set(local.map(l => l._id?.toString()));
        // local items already have full data; DB items may have more
        const merged   = [...local];
        dbItems.forEach(d => {
          if (!localIds.has(d._id?.toString())) merged.push(d);
        });
        setItems(merged);
      })
      .catch(() => {
        // fallback: only local
        setItems(loadLocalBank());
      })
      .finally(() => setLoading(false));
  }, []);

  const categories = ['all', ...Array.from(new Set(items.map(i => i.category).filter(Boolean)))];

  const filtered = items.filter(item => {
    const matchCat    = catFilter === 'all' || item.category === catFilter;
    const matchSearch = !search || item.question.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return (
    <div className="card">
      <div className="state-box">
        <div className="spinner" />
        <p>Loading your revision bank…</p>
      </div>
    </div>
  );

  return (
    <>
      {/* Header stat */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <span className="icon icon-green">✅</span>
            Recap Bank
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 400 }}>
              — {items.length} mastered question{items.length !== 1 ? 's' : ''}
            </span>
          </div>
        </div>

        {items.length === 0 ? (
          <div className="state-box" style={{ padding: '24px 0' }}>
            <p>No mastered questions yet.</p>
            <p style={{ marginTop: 8, fontSize: 12 }}>Answer questions correctly in the Quiz tab — they'll appear here.</p>
          </div>
        ) : (
          <>
            {/* Search + filter */}
            <div className="recap-controls">
              <input
                className="recap-search"
                type="text"
                placeholder="🔍 Search questions…"
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <div className="recap-cats">
                {categories.map(c => (
                  <button
                    key={c}
                    className={`filter-btn ${catFilter === c ? 'active' : ''}`}
                    style={catFilter === c && c !== 'all' ? { borderColor: CAT_COLORS[c], color: CAT_COLORS[c], background: `${CAT_COLORS[c]}18` } : {}}
                    onClick={() => setCat(c)}
                  >
                    {c === 'all' ? `All (${items.length})` : c}
                  </button>
                ))}
              </div>
            </div>

            {/* Question list */}
            <div className="review-list" style={{ marginTop: 16 }}>
              {filtered.length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: 14, padding: '12px 0' }}>No matches.</p>
              )}
              {filtered.map((item, idx) => {
                const isOpen = expanded === (item._id || idx);
                return (
                  <div
                    key={item._id || idx}
                    className="review-item review-correct"
                    style={{ cursor: 'pointer', animationDelay: `${idx * 0.03}s` }}
                    onClick={() => setExpanded(isOpen ? null : (item._id || idx))}
                  >
                    {/* Collapsed header */}
                    <div className="review-q-header">
                      <span className="review-q-num">#{idx + 1}</span>
                      <span className="question-category" style={{ margin: 0 }}>
                        📌 {item.category}
                      </span>
                      {item.answeredAt && (
                        <span style={{ fontSize: 11, color: 'var(--text-muted)', marginLeft: 'auto' }}>
                          {new Date(item.answeredAt).toLocaleDateString('en-IN')}
                        </span>
                      )}
                      <span style={{ fontSize: 14, color: 'var(--text-muted)', marginLeft: item.answeredAt ? 8 : 'auto' }}>
                        {isOpen ? '▲' : '▼'}
                      </span>
                    </div>

                    <p className="review-q-text" style={{ marginBottom: isOpen ? 14 : 0 }}>
                      {item.question}
                    </p>

                    {/* Expanded: show all options + explanation */}
                    {isOpen && (
                      <>
                        <div className="review-options">
                          {item.options.map((opt, i) => (
                            <div
                              key={i}
                              className={`review-opt ${i === item.correctIndex ? 'correct' : ''}`}
                            >
                              <span className="option-letter">{LETTERS[i]}</span>
                              <span>{opt}</span>
                              {i === item.correctIndex && (
                                <span className="opt-tag tag-correct">✓ Answer</span>
                              )}
                            </div>
                          ))}
                        </div>
                        {item.explanation && (
                          <div className="review-explanation">💡 {item.explanation}</div>
                        )}
                      </>
                    )}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );
}
