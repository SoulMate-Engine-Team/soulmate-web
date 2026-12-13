import { useEffect, useState } from 'react';
import { gameService } from '../services/gameService';

// The engine module list rarely changes, so it is fetched once and shared
let cache = null;

export function useModules() {
  const [modules, setModules] = useState(cache || []);
  useEffect(() => {
    if (cache) return;
    gameService.modules().then((m) => {
      cache = m;
      setModules(m);
    }).catch(() => {});
  }, []);
  return modules;
}
