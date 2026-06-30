import { useState } from 'react';
import Digest from './components/Digest';
import Quiz   from './components/Quiz';
import Stats  from './components/Stats';
import Recap  from './components/Recap';
import Notes  from './components/Notes';

const TABS = [
  { id: 'digest', label: 'Digest', icon: '🎙️' },
  { id: 'quiz',   label: 'Quiz',   icon: '❓' },
  { id: 'recap',  label: 'Recap',  icon: '📚' },
  { id: 'notes',  label: 'Notes',  icon: '📝' },
  { id: 'stats',  label: 'Stats',  icon: '📊' },
];

function formatDate() {
  return new Date().toLocaleDateString('en-IN', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });
}

export default function App() {
  const [tab, setTab] = useState('digest');

  return (
    <div className="app">
      <header className="header">
        <div className="header-logo">
          <div className="logo-icon">🧠</div>
          <div className="logo-text">
            <h1>SSC Prep Bot</h1>
            <p>Current Affairs · Daily MCQ</p>
          </div>
        </div>
        <div className="header-date">
          <div className="date-str">{formatDate()}</div>
          <div className="streak">🔥 Daily streak</div>
        </div>
      </header>

      <nav className="tab-nav" role="tablist">
        {TABS.map(t => (
          <button
            key={t.id}
            id={`tab-${t.id}`}
            role="tab"
            aria-selected={tab === t.id}
            className={`tab-btn ${tab === t.id ? 'active' : ''}`}
            onClick={() => setTab(t.id)}
          >
            <span>{t.icon}</span>
            {t.label}
          </button>
        ))}
      </nav>

      <main>
        {tab === 'digest' && <Digest />}
        {tab === 'quiz'   && <Quiz />}
        {tab === 'recap'  && <Recap />}
        {tab === 'notes'  && <Notes />}
        {tab === 'stats'  && <Stats />}
      </main>
    </div>
  );
}
