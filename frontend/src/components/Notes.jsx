import { useState, useEffect } from 'react';
import { fetchNotes, createNote, updateNote, deleteNote } from '../api';

const CATEGORIES = ['general', 'national', 'international', 'schemes', 'sports', 'awards'];

const CAT_COLORS = {
  general:       'var(--text-muted)',
  national:      'var(--accent)',
  international: 'var(--accent-2)',
  schemes:       'var(--accent-green)',
  sports:        'var(--accent-amber)',
  awards:        '#f472b6',
};

export default function Notes() {
  const [notes, setNotes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Form states
  const [isEditing, setIsEditing] = useState(false); // false (viewing/creating) | id (editing this note)
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [category, setCategory] = useState('general');

  // Search/Filter states
  const [search, setSearch] = useState('');
  const [filterCat, setFilterCat] = useState('all');

  useEffect(() => {
    loadNotes();
  }, []);

  const loadNotes = () => {
    setLoading(true);
    fetchNotes()
      .then(setNotes)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;

    try {
      if (isEditing) {
        // Update existing note
        const updated = await updateNote(isEditing, { title, content, category });
        setNotes(prev => prev.map(n => n._id === isEditing ? updated : n));
        setIsEditing(false);
      } else {
        // Create new note
        const created = await createNote({ title, content, category });
        setNotes(prev => [created, ...prev]);
      }
      // Reset form fields
      setTitle('');
      setContent('');
      setCategory('general');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleEditClick = (note) => {
    setIsEditing(note._id);
    setTitle(note.title);
    setContent(note.content);
    setCategory(note.category || 'general');
    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDeleteClick = async (id) => {
    if (!window.confirm('Are you sure you want to delete this note?')) return;
    try {
      await deleteNote(id);
      setNotes(prev => prev.filter(n => n._id !== id));
      if (isEditing === id) {
        setIsEditing(false);
        setTitle('');
        setContent('');
        setCategory('general');
      }
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCancelEdit = () => {
    setIsEditing(false);
    setTitle('');
    setContent('');
    setCategory('general');
  };

  const filteredNotes = notes.filter(n => {
    const matchCat = filterCat === 'all' || n.category === filterCat;
    const matchSearch = !search || 
      n.title.toLowerCase().includes(search.toLowerCase()) || 
      n.content.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  if (loading) return (
    <div className="card">
      <div className="state-box">
        <div className="spinner" />
        <p>Loading your study notes…</p>
      </div>
    </div>
  );

  return (
    <div className="notes-container">
      {/* Note Editor Form */}
      <div className="card">
        <div className="card-header">
          <div className="card-title">
            <span className="icon icon-amber">📝</span>
            {isEditing ? 'Edit Study Note' : 'Create New Note'}
          </div>
          {isEditing && (
            <button className="play-btn stop" onClick={handleCancelEdit}>
              Cancel Edit
            </button>
          )}
        </div>
        <form onSubmit={handleSubmit} className="note-form">
          <div className="form-group">
            <input
              type="text"
              placeholder="Note Title (e.g. Padma Awards 2026 facts)"
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="recap-search"
              required
            />
          </div>
          <div className="form-group mt-16">
            <textarea
              placeholder="Write your study notes or pointers here..."
              value={content}
              onChange={e => setContent(e.target.value)}
              className="note-textarea"
              rows={4}
              required
            />
          </div>
          <div className="form-row mt-16">
            <div className="form-group select-group">
              <label className="form-label">Category:</label>
              <select
                value={category}
                onChange={e => setCategory(e.target.value)}
                className="note-select"
              >
                {CATEGORIES.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
            <button type="submit" className="play-btn primary submit-note-btn">
              {isEditing ? 'Update Note' : 'Save Note'}
            </button>
          </div>
        </form>
      </div>

      {/* Notes Browser */}
      <div className="card mt-16">
        <div className="card-header">
          <div className="card-title">
            <span className="icon icon-blue">📚</span>
            My Notebook
            <span style={{ fontSize: 13, color: 'var(--text-muted)', fontWeight: 400 }}>
              — {notes.length} note{notes.length !== 1 ? 's' : ''} saved
            </span>
          </div>
        </div>

        {notes.length === 0 ? (
          <div className="state-box" style={{ padding: '24px 0' }}>
            <p>Your notebook is empty.</p>
            <p style={{ marginTop: 8, fontSize: 12 }}>Create revision cards above to help you remember key SSC CGL facts.</p>
          </div>
        ) : (
          <>
            {/* Search and Filters */}
            <div className="recap-controls">
              <input
                className="recap-search"
                type="text"
                placeholder="🔍 Search notes title or content..."
                value={search}
                onChange={e => setSearch(e.target.value)}
              />
              <div className="recap-cats">
                <button
                  className={`filter-btn ${filterCat === 'all' ? 'active' : ''}`}
                  onClick={() => setFilterCat('all')}
                >
                  All ({notes.length})
                </button>
                {CATEGORIES.map(cat => {
                  const count = notes.filter(n => n.category === cat).length;
                  if (count === 0) return null;
                  return (
                    <button
                      key={cat}
                      className={`filter-btn ${filterCat === cat ? 'active' : ''}`}
                      style={filterCat === cat ? { borderColor: CAT_COLORS[cat], color: CAT_COLORS[cat], background: `${CAT_COLORS[cat]}18` } : {}}
                      onClick={() => setFilterCat(cat)}
                    >
                      {cat} ({count})
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Notes List */}
            <div className="notes-grid mt-24">
              {filteredNotes.length === 0 && (
                <p style={{ color: 'var(--text-muted)', fontSize: 14, padding: '12px 0' }}>No matching notes found.</p>
              )}
              {filteredNotes.map((note, idx) => (
                <div
                  key={note._id}
                  className="note-card"
                  style={{ animationDelay: `${idx * 0.04}s` }}
                >
                  <div className="note-card-header">
                    <span
                      className="question-category"
                      style={{
                        margin: 0,
                        borderColor: `${CAT_COLORS[note.category || 'general']}35`,
                        color: CAT_COLORS[note.category || 'general'],
                        background: `${CAT_COLORS[note.category || 'general']}10`
                      }}
                    >
                      📌 {note.category || 'general'}
                    </span>
                    <span className="note-date">
                      {new Date(note.updatedAt).toLocaleDateString('en-IN')}
                    </span>
                  </div>
                  <h3 className="note-card-title">{note.title}</h3>
                  <p className="note-card-content">{note.content}</p>
                  <div className="note-card-actions">
                    <button className="note-action-btn edit" onClick={() => handleEditClick(note)}>
                      ✏️ Edit
                    </button>
                    <button className="note-action-btn delete" onClick={() => handleDeleteClick(note._id)}>
                      🗑️ Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
