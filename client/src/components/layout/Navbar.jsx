import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Library, ShieldCheck, Plus } from 'lucide-react';
import Logo from './Logo';
import Avatar from '../ui/Avatar';
import { useAuth } from '../../context/AuthContext';

const LINKS = [
  { to: '/games', label: 'Games' },
  { to: '/tutorials', label: 'Tutorials' },
  { to: '/changelog', label: 'Changelog' },
  { to: '/analytics', label: 'Analytics' }
];

const navClass = ({ isActive }) =>
  `rounded-md px-3 py-2 text-sm font-medium transition-colors ${isActive ? 'text-paper' : 'text-paper-muted hover:text-paper'}`;

function UserMenu() {
  const { user, isAdmin, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    const close = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('mousedown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);

  const item = 'flex w-full items-center gap-2 rounded-md px-3 py-2 text-left text-sm text-paper-muted hover:bg-ink-800 hover:text-paper';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center gap-2 rounded-full">
        <Avatar user={user} size={32} />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div role="menu" className="absolute right-0 z-40 mt-2 w-56 rounded-xl border border-ink-700 bg-ink-850 p-1.5 shadow-2xl shadow-ink-950" onClick={() => setOpen(false)}>
          <div className="px-3 py-2">
            <p className="text-sm font-semibold text-paper">{user.displayName}</p>
            <p className="text-xs text-paper-faint">{isAdmin ? 'Core maintainer' : 'Developer'}</p>
          </div>
          <Link role="menuitem" to={`/u/${user.username}`} className={item}><User size={15} /> Profile</Link>
          <Link role="menuitem" to="/library" className={item}><Library size={15} /> My library</Link>
          {isAdmin && <Link role="menuitem" to="/admin" className={item}><ShieldCheck size={15} /> Admin dashboard</Link>}
          <button role="menuitem" className={item} onClick={() => { logout(); navigate('/'); }}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

export default function Navbar() {
  const { user, loading } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-ink-700/70 bg-ink-900/90 backdrop-blur">
      <nav className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4 sm:px-6" aria-label="Main">
        <Logo />
        <div className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={navClass}>{l.label}</NavLink>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {!loading && !user && (
            <>
              <Link to="/login" className="btn-ghost hidden sm:inline-flex">Sign in</Link>
              <Link to="/register" className="btn-primary">Create account</Link>
            </>
          )}
          {user && (
            <>
              <Link to="/games/new" className="btn-secondary hidden sm:inline-flex"><Plus size={16} /> Submit a game</Link>
              <UserMenu />
            </>
          )}
          <button className="btn-ghost px-2 md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-expanded={mobileOpen} aria-label="Menu">
            {mobileOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </nav>
      {mobileOpen && (
        <div className="border-t border-ink-700 px-4 py-3 md:hidden">
          {LINKS.map((l) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `block ${navClass({ isActive })}`}>{l.label}</NavLink>
          ))}
          {user ? (
            <NavLink to="/games/new" className={({ isActive }) => `block ${navClass({ isActive })}`}>Submit a game</NavLink>
          ) : (
            <NavLink to="/login" className={({ isActive }) => `block ${navClass({ isActive })}`}>Sign in</NavLink>
          )}
        </div>
      )}
    </header>
  );
}
