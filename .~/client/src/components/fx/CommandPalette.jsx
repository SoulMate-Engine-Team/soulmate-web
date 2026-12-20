import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Search } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useAchievements } from '../../context/AchievementsContext';
import { gameService } from '../../services/gameService';
import { tutorialService } from '../../services/tutorialService';

// Ctrl+K command palette. Plain words search pages, games and tutorials;
// sentences starting with a verb are read like a text adventure (go, look, take, inventory, help).
const VERBS = ['go', 'goto', 'walk', 'enter', 'look', 'examine', 'take', 'get', 'inventory', 'i', 'help', 'insert', 'use'];

const ROOMS = {
  '/': 'The home page. A code editor hums next to a tiny running game. Exits: games, tutorials, changelog, analytics.',
  '/games': 'The games hall. Cartridges line the walls, each one built with Soul-Mate.',
  '/tutorials': 'The library of tutorials. Scrolls are sorted from beginner to advanced.',
  '/changelog': 'The release log. Each version is carved into the wall in pink.',
  '/analytics': 'A control room full of cyan charts.',
  '/achievements': 'The trophy room. Your achievements glitter on the shelves.'
};

const norm = (s) => s.toLowerCase().replace(/[^a-z0-9#+ ]/g, ' ').replace(/\s+/g, ' ').trim();

export default function CommandPalette({ onClose }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { user, isAdmin } = useAuth();
  const settings = useSettings();
  const { unlock, count, total } = useAchievements();
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const [log, setLog] = useState([]);
  const [items, setItems] = useState({ games: [], tutorials: [] });
  const input = useRef(null);
  const restore = useRef(document.activeElement);

  useEffect(() => {
    unlock('palette');
    input.current?.focus();
    Promise.all([gameService.list({}).catch(() => []), tutorialService.list({}).catch(() => [])]).then(([games, tutorials]) => setItems({ games, tutorials }));
    const prev = restore.current;
    return () => prev?.focus?.();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const go = (to) => {
    navigate(to);
    onClose();
  };

  const commands = useMemo(() => {
    const list = [
      { label: 'Home', hint: 'Page', run: () => go('/') },
      { label: 'Games', hint: 'Page', run: () => go('/games') },
      { label: 'Tutorials', hint: 'Page', run: () => go('/tutorials') },
      { label: 'Tutorial quest map', hint: 'Page', run: () => go('/tutorials?view=map') },
      { label: 'Changelog', hint: 'Page', run: () => go('/changelog') },
      { label: 'Analytics', hint: 'Page', run: () => go('/analytics') },
      { label: 'Achievements and settings', hint: 'Page', run: () => go('/achievements') },
      ...(user ? [
        { label: 'My library', hint: 'Page', run: () => go('/library') },
        { label: 'Submit a game', hint: 'Action', run: () => go('/games/new') },
        { label: 'Write a tutorial', hint: 'Action', run: () => go('/tutorials/new') }
      ] : [{ label: 'Sign in', hint: 'Page', run: () => go('/login') }]),
      ...(isAdmin ? [{ label: 'Admin dashboard', hint: 'Page', run: () => go('/admin') }] : []),
      { label: `Turn CRT effects ${settings.crt ? 'off' : 'on'}`, hint: 'Setting', run: () => { settings.toggle('crt'); onClose(); } },
      { label: `Turn calm mode ${settings.calm ? 'off' : 'on'}`, hint: 'Setting', run: () => { settings.toggle('calm'); onClose(); } },
      { label: `Turn sound ${settings.sound ? 'off' : 'on'}`, hint: 'Setting', run: () => { settings.toggle('sound'); onClose(); } },
      { label: `${settings.mascot ? 'Hide' : 'Show'} the souls`, hint: 'Setting', run: () => { settings.toggle('mascot'); onClose(); } },
      { label: 'dotnet build', hint: 'Terminal', run: () => { onClose(); window.dispatchEvent(new Event('soulmate:build')); } },
      ...items.games.map((g) => ({ label: g.title, hint: 'Game', run: () => go(`/games/${g.id}`) })),
      ...items.tutorials.map((t) => ({ label: t.title, hint: 'Tutorial', run: () => go(`/tutorials/${t.id}`) }))
    ];
    return list;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [items, user, isAdmin, settings]);

  const say = (text) => setLog((l) => [...l.slice(-4), text]);

  // The text-adventure parser
  const adventure = (raw) => {
    unlock('adventurer');
    const words = norm(raw).split(' ');
    const verb = words[0];
    const rest = words.slice(1).filter((w) => !['to', 'the', 'at', 'a', 'into'].includes(w)).join(' ');
    const find = (s) => commands.find((c) => norm(c.label) === s) || commands.find((c) => norm(c.label).includes(s));
    if (verb === 'help') return say('Verbs: GO <place>, LOOK, LOOK AT <thing>, TAKE DOWNLOAD, INVENTORY, INSERT COIN. Or just type to search.');
    if (verb === 'inventory' || verb === 'i') return say(`You carry ${count} of ${total} achievements and a strong sense of purpose.`);
    if (verb === 'insert') return go('/games');
    if (verb === 'look' || verb === 'examine') {
      if (!rest || rest === 'around') {
        const room = ROOMS[pathname] || (pathname.startsWith('/games/') ? 'A game page. A download glows in the sidebar.' : pathname.startsWith('/tutorials/') ? 'A tutorial. Steps lead onward to the right.' : 'A quiet page. Nothing moves.');
        return say(room);
      }
      const g = items.games.find((x) => norm(x.title).includes(rest));
      if (g) return say(`${g.title}: ${g.tagline}`);
      const t = items.tutorials.find((x) => norm(x.title).includes(rest));
      if (t) return say(`${t.title}: ${t.summary}`);
      return say(`You see no ${rest} here.`);
    }
    if (verb === 'take' || verb === 'get' || verb === 'use') {
      if (rest.startsWith('download')) {
        const link = document.querySelector('a[href*="/download?platform="]');
        if (link) {
          link.click();
          return say('You take the download. It is surprisingly light.');
        }
        return say('There is no download here. Try: GO GAMES.');
      }
      return say(`You can't take ${rest || 'that'}.`);
    }
    if (['go', 'goto', 'walk', 'enter'].includes(verb)) {
      if (!rest) return say('Go where?');
      if (['home', 'back home', 'start'].includes(rest)) return go('/');
      const target = find(rest);
      if (target) return target.run();
      return say(`You can't find ${rest} from here.`);
    }
    return say(`I don't know how to "${verb}".`);
  };

  const query = norm(q);
  const isAdventure = query && VERBS.includes(query.split(' ')[0]);
  const results = useMemo(() => {
    const matches = query && !isAdventure ? commands.filter((c) => norm(c.label).includes(query)) : commands.slice(0, 8);
    return (isAdventure ? [{ label: `> ${q}`, hint: 'Adventure', run: () => adventure(q) }] : []).concat(matches.slice(0, 9));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query, commands, isAdventure]);

  useEffect(() => setSel(0), [query]);

  const onKey = (e) => {
    if (e.key === 'Escape') onClose();
    else if (e.key === 'ArrowDown') { e.preventDefault(); setSel((s) => Math.min(s + 1, results.length - 1)); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setSel((s) => Math.max(s - 1, 0)); }
    else if (e.key === 'Enter') {
      e.preventDefault();
      const r = results[sel];
      if (r) r.run();
      if (r?.hint === 'Adventure') setQ('');
    }
  };

  return (
    <div className="fixed inset-0 z-[250] flex items-start justify-center bg-[rgba(7,7,8,0.84)] px-4 pt-[12vh]" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-label="Command palette" className="panel w-full max-w-xl" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center gap-3 border-b border-line-strong px-4">
          <Search size={16} className="text-ink-faint" />
          <input
            ref={input}
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={onKey}
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-list"
            aria-activedescendant={results[sel] ? `palette-${sel}` : undefined}
            aria-label="Search or type a command"
            placeholder='Search, or try "look around"'
            className="h-12 flex-1 bg-transparent font-mono text-[14px] text-ink placeholder:text-ink-faint focus:outline-none"
          />
          <kbd className="micro border border-line-strong px-1.5 py-0.5 text-ink-faint">Esc</kbd>
        </div>
        {log.length > 0 && (
          <div className="border-b border-line-strong bg-sunken px-4 py-3" aria-live="polite">
            {log.map((l, i) => <p key={i} className={`text-body-sm ${i === log.length - 1 ? 'text-ink' : 'text-ink-faint'}`}>{l}</p>)}
          </div>
        )}
        <ul id="palette-list" role="listbox" className="max-h-[50vh] overflow-auto py-2">
          {results.map((r, i) => (
            <li
              key={`${r.hint}-${r.label}`}
              id={`palette-${i}`}
              role="option"
              aria-selected={i === sel}
              onMouseEnter={() => setSel(i)}
              onClick={() => { r.run(); if (r.hint === 'Adventure') setQ(''); }}
              className={`flex cursor-pointer items-center justify-between gap-4 px-4 py-2 text-body-sm ${i === sel ? 'bg-raised text-ink shadow-[inset_3px_0_0_rgb(var(--channel))]' : 'text-ink-muted'}`}
            >
              <span className="truncate">{r.label}</span>
              <span className="micro shrink-0 text-ink-faint">{r.hint}</span>
            </li>
          ))}
          {results.length === 0 && <li className="log px-4 py-3 text-ink-faint">Nothing found · try "help"</li>}
        </ul>
        <p className="micro flex justify-between border-t border-line-strong px-4 py-2 text-ink-faint">
          <span>↑↓ choose · Enter run</span><span>Ctrl K</span>
        </p>
      </div>
    </div>
  );
}
