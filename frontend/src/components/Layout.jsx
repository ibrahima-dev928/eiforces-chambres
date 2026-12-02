import { useState } from 'react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import Logo from './Logo.jsx';
import { ROLE_LABEL } from '../constants.js';

const NAV = [
  { to: '/', label: 'Tableau de bord', end: true },
  { to: '/batiments', label: 'Bâtiments' },
  { to: '/chambres', label: 'Chambres' },
  { to: '/stagiaires', label: 'Stagiaires' },
  { to: '/affectations', label: 'Affectations' },
  { to: '/renovations', label: 'Rénovations' },
  { to: '/signalements', label: 'Signalements' },
  { to: '/equipements', label: 'Équipements' },
  { to: '/utilisateurs', label: 'Utilisateurs', only: 'super_admin' }
];

export default function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const current = NAV.find((n) => (n.end ? pathname === n.to : pathname.startsWith(n.to)));

  return (
    <div className="shell">
      <aside className={`sidebar ${open ? 'open' : ''}`}>
        <Logo onDark />
        <nav onClick={() => setOpen(false)}>
          {NAV.filter((n) => !n.only || n.only === user?.role).map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end} className={({ isActive }) => (isActive ? 'active' : '')}>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <div className="who">
            <strong>{user?.nom}</strong>
            <span>{ROLE_LABEL[user?.role] ?? user?.role}</span>
          </div>
          <button className="btn btn-ghost-dark" onClick={logout}>Se déconnecter</button>
        </div>
      </aside>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}

      <div className="main">
        <header className="topbar">
          <button className="icon-btn menu-btn" onClick={() => setOpen(true)} aria-label="Ouvrir le menu">☰</button>
          <span className="topbar-title">{current?.label}</span>
        </header>
        <main className="content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
