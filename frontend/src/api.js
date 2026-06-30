const BASE = 'http://localhost:5000/api';

export async function fetchDigest() {
  const res = await fetch(`${BASE}/digest/today`);
  if (!res.ok) throw new Error('Failed to fetch digest');
  return res.json();
}

export async function fetchQuiz() {
  const res = await fetch(`${BASE}/quiz/today`);
  if (!res.ok) throw new Error('Failed to fetch quiz');
  return res.json();
}

// Smart session: new questions + unmastered wrong ones mixed together
export async function fetchQuizSession() {
  const res = await fetch(`${BASE}/quiz/session`);
  if (!res.ok) throw new Error('Failed to fetch quiz session');
  return res.json();
}

export async function submitAnswer(questionId, selectedIndex) {
  const res = await fetch(`${BASE}/quiz/answer`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ questionId, selectedIndex }),
  });
  if (!res.ok) throw new Error('Failed to submit answer');
  return res.json();
}

export async function fetchStats() {
  const res = await fetch(`${BASE}/quiz/stats`);
  if (!res.ok) throw new Error('Failed to fetch stats');
  return res.json();
}

export async function fetchWeakCategories() {
  const res = await fetch(`${BASE}/quiz/weak-categories`);
  if (!res.ok) throw new Error('Failed to fetch weak categories');
  return res.json();
}

// All questions the user has ever answered correctly — full data for revision
export async function fetchRecap() {
  const res = await fetch(`${BASE}/quiz/recap`);
  if (!res.ok) throw new Error('Failed to fetch recap');
  return res.json();
}

export async function fetchNotes() {
  const res = await fetch(`${BASE}/notes`);
  if (!res.ok) throw new Error('Failed to fetch notes');
  return res.json();
}

export async function createNote(note) {
  const res = await fetch(`${BASE}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(note),
  });
  if (!res.ok) throw new Error('Failed to create note');
  return res.json();
}

export async function updateNote(id, note) {
  const res = await fetch(`${BASE}/notes/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(note),
  });
  if (!res.ok) throw new Error('Failed to update note');
  return res.json();
}

export async function deleteNote(id) {
  const res = await fetch(`${BASE}/notes/${id}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete note');
  return res.json();
}
