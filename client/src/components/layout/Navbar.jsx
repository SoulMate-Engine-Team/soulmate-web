import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, LogOut, User, Library, ShieldCheck, Plus, Power, Volume2, VolumeX, Search, Trophy } from 'lucide-react';
import Logo from './Logo';
import Avatar from '../ui/Avatar';
import Switch from '../ui/Switch';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useAchievements } from '../../context/AchievementsContext';

const LINKS = [
  { to: '/games', label: 'Games' },
  { to: '/tutorials', label: 'Tutorials' },
  { to: '/changelog', label: 'Changelog' },
  { to: '/analytics', label: 'Analytics' }
];

const index = (i) => String(i + 1).padStart(2, '0');

const navClass = ({ isActive }) =>
  `relative inline-flex h-12 items-center gap-1.5 font-mono text-label font-semibold uppercase transition-colors ${
    isActive ? 'text-ink after:absolute after:inset-x-0 after:-bottom-px after:h-[3px] after:bg-channel' : 'text-ink-muted hover:text-ink'
  }`;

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

  const item = 'flex h-10 w-full items-center gap-3 px-4 text-left font-mono text-label font-semibold uppercase text-ink-muted hover:bg-raised hover:text-ink';
  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex items-center">
        <Avatar user={user} size={32} />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div role="menu" className="panel absolute right-0 z-40 mt-2 w-60 py-2" onClick={() => setOpen(false)}>
          <div className="border-b border-line-strong px-4 pb-3 pt-1">
            <p className="text-body-sm font-semibold text-ink">{user.displayName}</p>
            <p className="micro mt-1 text-ink-faint">{isAdmin ? 'Core maintainer' : 'Developer'} · @{user.username}</p>
          </div>
          <Link role="menuitem" to={`/u/${user.username}`} className={item}><User size={16} /> Profile</Link>
          <Link role="menuitem" to="/library" className={item}><Library size={16} /> My library</Link>
          {isAdmin && <Link role="menuitem" to="/admin" className={item}><ShieldCheck size={16} /> Admin dashboard</Link>}
          <Link role="menuitem" to="/achievements" className={item}><Trophy size={16} /> Achievements</Link>
          <button role="menuitem" className={item} onClick={() => { logout(); navigate('/'); }}>
            <LogOut size={16} /> Sign out
          </button>
        </div>
      )}
    </div>
  );
}

// Chunky CRT power button: plays a one-time power-off / power-on line (skipped in calm mode)
function PowerButton() {
  const { crt, calm, set } = useSettings();
  const { unlock } = useAchievements();
  const [anim, setAnim] = useState(null);
  const offOnce = useRef(false);
  const press = () => {
    const next = !crt;
    if (!next) offOnce.current = true;
    if (next && offOnce.current) unlock('unplugged');
    if (!calm) {
      setAnim(next ? 'on' : 'off');
      setTimeout(() => setAnim(null), 340);
    }
    set({ crt: next });
  };
  return (
    <>
      <button onClick={press} aria-pressed={crt} title={crt ? 'Turn CRT effects off' : 'Turn CRT effects on'}
        className={`btn-secondary btn-sm gap-1.5 px-2 ${crt ? 'text-channel' : 'text-ink-faint'}`}>
        <Power size={16} strokeWidth={2.5} /><span className="micro font-semibold">CRT</span>
      </button>
      {anim && <div className={`crt-power ${anim}`} aria-hidden="true" />}
    </>
  );
}

function SoundButton() {
  const { sound, toggle } = useSettings();
  return (
    <button onClick={() => toggle('sound')} aria-pressed={sound} title={sound ? 'Mute music' : 'Play music'}
      className={`btn-secondary btn-sm btn-icon ${sound ? 'text-channel' : 'text-ink-faint'}`}>
      {sound ? <Volume2 size={16} /> : <VolumeX size={16} />}
      <span className="sr-only">Sound</span>
    </button>
  );
}

export default function Navbar() {
  const { user, loading } = useAuth();
  const { calm, toggle } = useSettings();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  return (
    <header className="sticky top-0 z-30 border-b border-line-strong bg-void">
      <nav className="mx-auto flex h-12 max-w-container items-center gap-8 px-4 sm:px-6" aria-label="Main">
        <Logo />
        <div className="hidden h-full items-center gap-6 md:flex">
          {LINKS.map((l, i) => (
            <NavLink key={l.to} to={l.to} className={navClass}>
              <small className="micro text-ink-faint">{index(i)}</small>{l.label}
            </NavLink>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3">
          <button onClick={() => window.dispatchEvent(new Event('soulmate:palette'))} className="btn-ghost btn-sm hidden gap-2 xl:inline-flex" title="Command palette">
            <Search size={14} /><kbd className="micro">Ctrl K</kbd>
          </button>
          <div className="hidden items-center gap-2 lg:flex">
            <PowerButton />
            <SoundButton />
            <Switch label="Calm" checked={calm} onChange={() => toggle('calm')} />
          </div>
          {!loading && !user && (
            <>
              <Link to="/login" className="btn-ghost btn-sm hidden sm:inline-flex">Sign in</Link>
              <Link to="/register" className="btn-primary btn-sm">Create account</Link>
            </>
          )}
          {user && (
            <>
              <Link to="/games/new" className="btn-secondary btn-sm hidden sm:inline-flex"><Plus size={14} /> Submit a game</Link>
              <UserMenu />
            </>
          )}
          <button className="btn-secondary btn-sm btn-icon md:hidden" onClick={() => setMobileOpen((o) => !o)} aria-expanded={mobileOpen} aria-label="Menu">
            {mobileOpen ? <X size={16} /> : <Menu size={16} />}
          </button>
        </div>
      </nav>
      {mobileOpen && (
        <div className="border-t border-line-strong px-4 py-2 md:hidden">
          {LINKS.map((l, i) => (
            <NavLink key={l.to} to={l.to} className={({ isActive }) => `flex h-12 items-center gap-3 border-b border-line font-mono text-label font-semibold uppercase ${isActive ? 'text-channel' : 'text-ink-muted'}`}>
              <small className="micro text-ink-faint">{index(i)}</small>{l.label}
            </NavLink>
          ))}
          <div className="flex h-12 items-center justify-between">
            {user ? (
              <NavLink to="/games/new" className="font-mono text-label font-semibold uppercase text-ink-muted">+ Submit a game</NavLink>
            ) : (
              <NavLink to="/login" className="font-mono text-label font-semibold uppercase text-ink-muted">Sign in</NavLink>
            )}
            <NavLink to="/achievements" className="font-mono text-label font-semibold uppercase text-ink-muted">Achievements</NavLink>
          </div>
          <div className="flex h-12 items-center justify-between gap-3">
            <PowerButton />
            <SoundButton />
            <Switch label="Calm" checked={calm} onChange={() => toggle('calm')} />
          </div>
        </div>
      )}
    </header>
  );
}
