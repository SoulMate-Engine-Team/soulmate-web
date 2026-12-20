import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { useToast } from './ToastContext';

// Achievements are stored in this browser only. They unlock cosmetic rewards and never gate content.
export const ACHIEVEMENTS = [
  { id: 'boot', title: 'Insert coin', text: 'Sit through the boot sequence.' },
  { id: 'games', title: 'Window shopper', text: 'Open three different games.', goal: 3 },
  { id: 'tutorials', title: 'Bookworm', text: 'Read three different tutorials.', goal: 3 },
  { id: 'graduate', title: 'Graduate', text: 'Mark a tutorial as complete.' },
  { id: 'hotreload', title: 'Hot reloader', text: 'Edit the code on the home page.' },
  { id: 'dungeon', title: 'Dungeon crawler', text: 'Add every module in the architecture dungeon.' },
  { id: 'composer', title: 'Composer', text: 'Play the music with four or more instruments.' },
  { id: 'palette', title: 'Power user', text: 'Open the command palette.' },
  { id: 'adventurer', title: 'Adventurer', text: 'Use a text-adventure verb in the palette (look, take, go).' },
  { id: 'build', title: 'It compiles', text: 'Type dotnet build anywhere on the site.' },
  { id: 'unplugged', title: 'Unplugged', text: 'Switch the CRT off and on again.' },
  { id: 'wizard', title: 'Lost and found', text: 'Meet the wizard on the 404 page.' }
];

// Cosmetic rewards unlock at these totals
export const REWARDS = [
  { key: 'trail', title: 'Pixel trail', text: 'The cursor leaves a short trail of pixels.', at: 3 },
  { key: 'burst', title: 'Click sparks', text: 'Clicking throws a small burst of pixels.', at: 6 }
];

const KEY = 'soulmate.achievements';
const load = () => {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null') || { unlocked: {}, seen: {} };
  } catch {
    return { unlocked: {}, seen: {} };
  }
};

const AchievementsContext = createContext(null);

export function AchievementsProvider({ children }) {
  const [state, setState] = useState(load);
  const toast = useToast();
  const pending = useRef([]);

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(state));
    } catch {
      /* keep for this tab only */
    }
    // Toasts are sent after the state update, never from inside it
    // (deduplicated: React may run a state updater twice in development)
    const fresh = [...new Map(pending.current.splice(0).map((a) => [a.id, a])).values()];
    fresh.forEach((a) => toast(`Achievement unlocked · ${a.title}`, 'achievement'));
  }, [state, toast]);

  const unlock = useCallback((id) => {
    setState((s) => {
      if (s.unlocked[id]) return s;
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      if (!a) return s;
      pending.current.push(a);
      return { ...s, unlocked: { ...s.unlocked, [id]: new Date().toISOString() } };
    });
  }, []);

  // Counts distinct items (game ids, tutorial ids) toward achievements with a goal
  const track = useCallback((id, item) => {
    setState((s) => {
      const list = s.seen[id] || [];
      if (list.includes(String(item))) return s;
      const nextList = [...list, String(item)];
      const a = ACHIEVEMENTS.find((x) => x.id === id);
      const done = a?.goal && nextList.length >= a.goal && !s.unlocked[id];
      if (done) pending.current.push(a);
      return {
        seen: { ...s.seen, [id]: nextList },
        unlocked: done ? { ...s.unlocked, [id]: new Date().toISOString() } : s.unlocked
      };
    });
  }, []);

  const reset = useCallback(() => setState({ unlocked: {}, seen: {} }), []);

  const value = useMemo(() => {
    const count = Object.keys(state.unlocked).length;
    return {
      unlocked: state.unlocked,
      seen: state.seen,
      count,
      total: ACHIEVEMENTS.length,
      rewardUnlocked: (key) => count >= (REWARDS.find((r) => r.key === key)?.at ?? Infinity),
      unlock,
      track,
      reset
    };
  }, [state, unlock, track, reset]);

  return <AchievementsContext.Provider value={value}>{children}</AchievementsContext.Provider>;
}

export const useAchievements = () => useContext(AchievementsContext);
