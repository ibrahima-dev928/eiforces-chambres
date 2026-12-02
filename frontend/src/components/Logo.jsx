import { useState } from 'react';

// Dépose le logo officiel dans frontend/public (logo.png, logo.jpg, logo.jpeg, logo.webp ou logo.svg).
const CANDIDATES = ['/logo.png', '/logo.jpg', '/logo.jpeg', '/logo.webp', '/logo.svg'];

export default function Logo({ onDark = false }) {
  const [i, setI] = useState(0);
  return (
    <div className={`logo ${onDark ? 'logo-dark' : ''}`}>
      {i < CANDIDATES.length ? (
        <img src={CANDIDATES[i]} alt="Logo EIFORCES" onError={() => setI(i + 1)} />
      ) : (
        <span className="logo-mark" aria-hidden="true">E</span>
      )}
      <div className="logo-text">
        <strong>EIFORCES</strong>
        <span>Gestion des chambres</span>
      </div>
    </div>
  );
}
