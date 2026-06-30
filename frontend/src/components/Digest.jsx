import { useState, useEffect, useRef } from 'react';
import { fetchDigest } from '../api';

export default function Digest() {
  const [bullets, setBullets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [speaking, setSpeaking] = useState(false);
  const [activeBullet, setActiveBullet] = useState(-1);
  const utterancesRef = useRef([]);

  useEffect(() => {
    fetchDigest()
      .then(data => setBullets(data.bullets || []))
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const stopSpeech = () => {
    window.speechSynthesis.cancel();
    setSpeaking(false);
    setActiveBullet(-1);
  };

  const playSpeech = () => {
    if (!bullets.length) return;
    window.speechSynthesis.cancel();
    setSpeaking(true);
    setActiveBullet(0);

    bullets.forEach((bullet, i) => {
      const u = new SpeechSynthesisUtterance(bullet);
      u.rate = 0.95;
      u.pitch = 1;

      u.onstart = () => setActiveBullet(i);
      u.onend = () => {
        if (i === bullets.length - 1) {
          setSpeaking(false);
          setActiveBullet(-1);
        }
      };

      utterancesRef.current[i] = u;
      window.speechSynthesis.speak(u);
    });
  };

  if (loading) return (
    <div className="card">
      <div className="state-box">
        <div className="spinner" />
        <p>Fetching today's digest…</p>
      </div>
    </div>
  );

  if (error) return (
    <div className="card">
      <div className="state-box">
        <p style={{ color: 'var(--accent-red)' }}>⚠ {error}</p>
      </div>
    </div>
  );

  return (
    <div className="card">
      <div className="card-header">
        <div className="card-title">
          <span className="icon icon-blue">🎙️</span>
          Today's Digest
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          {speaking
            ? <button className="play-btn stop" onClick={stopSpeech}>⏹ Stop</button>
            : <button className="play-btn primary" onClick={playSpeech} disabled={!bullets.length}>
                ▶ Play All
              </button>
          }
        </div>
      </div>

      {bullets.length === 0
        ? <div className="state-box"><p className="text-muted">No bullets available yet.</p></div>
        : (
          <ul className="bullets-list">
            {bullets.map((b, i) => (
              <li key={i} className={`bullet-item ${activeBullet === i ? 'speaking' : ''}`}>
                <span className="bullet-num">{i + 1}</span>
                <span className="bullet-text">{b}</span>
              </li>
            ))}
          </ul>
        )
      }
    </div>
  );
}
