import { lazy, Suspense, useState } from 'react';
import { Link } from 'react-router-dom';
import HotReloadHero from '../components/home/HotReloadHero';
import GameCard from '../components/games/GameCard';
import TutorialCard from '../components/tutorials/TutorialCard';
import SectionHead from '../components/layout/SectionHead';
import TraceConnector from '../components/ui/TraceConnector';
import Markdown from '../components/ui/Markdown';
import Tabs from '../components/ui/Tabs';

const ModuleDungeon = lazy(() => import('../components/home/ModuleDungeon'));
import { useAsync } from '../hooks/useAsync';
import { useModules } from '../hooks/useModules';
import { gameService } from '../services/gameService';
import { tutorialService } from '../services/tutorialService';
import { changelogService } from '../services/changelogService';
import { formatDate, pad } from '../utils/format';

const STEPS = [
  { title: 'Clone and open in your IDE', code: 'git clone …/soulmate-engine', text: 'Visual Studio, Rider or VS Code. There is no separate editor to install.' },
  { title: 'Reference the modules you need', code: '<ProjectReference Include="InputModule" />', text: 'Leave out audio or physics and they are never loaded or shipped.' },
  { title: 'Build and run', code: 'dotnet run', text: 'Your scenes are C# files, so Git diffs, code review and CI just work.' }
];

const container = 'mx-auto max-w-container px-4 sm:px-6';

export default function HomePage() {
  const games = useAsync(() => gameService.list({ official: true, sort: 'featured' }), []);
  const tutorials = useAsync(() => tutorialService.list({ difficulty: 'beginner', sort: 'popular' }), []);
  const changelog = useAsync(() => changelogService.list(), []);
  const modules = useModules();
  const latest = changelog.data?.[0];
  const [moduleView, setModuleView] = useState('map');

  return (
    <>
      {/* Hero */}
      <section className="dotgrid">
        <div className={`${container} pb-12 pt-16 sm:pb-16 sm:pt-24`}>
          <p className="label mb-6 flex items-center gap-2">
            <span className="h-2 w-2 bg-channel" aria-hidden="true" /> System ready · modular game engine for .NET
          </p>
          <h1 className="headline max-w-[14ch] text-headline-lg sm:text-headline-xl">your IDE is the editor.</h1>
          <p className="mt-6 max-w-prose text-ink-muted">
            Soul-Mate is a modular game engine for .NET. Scenes, entities and behaviour live in plain C# files, and you import
            only the modules your game uses. Change a number below and watch the running game pick it up.
          </p>
          <div className="mt-10">
            <HotReloadHero />
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-4">
            <Link to="/games" className="btn-primary btn-lg"><span className="font-pixel text-px-sm" aria-hidden="true">▸</span> Play the demos</Link>
            <Link to="/tutorials" className="btn-ghost">&gt; Start the first tutorial</Link>
          </div>
        </div>
      </section>

      <div className={container}><TraceConnector /></div>

      {/* Official demos */}
      <section className={`${container} py-12`} aria-labelledby="demos">
        <SectionHead id="demos" title="built by the core team" note="Six games made only with the public API. Download them for Windows or Linux and read the source.">
          <Link to="/games" className="btn-ghost hidden sm:inline-flex">&gt; All games</Link>
        </SectionHead>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {(games.data || []).slice(0, 6).map((g) => <GameCard key={g.id} game={g} />)}
          {games.loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="skeleton h-80" />)}
        </div>
      </section>

      {/* Workflow: a real sequence, so it is numbered */}
      <section className={`${container} py-12`} aria-labelledby="workflow">
        <SectionHead id="workflow" title="from clone to running game" />
        <ol className="mt-12 grid gap-6 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="panel p-6">
              <span className="pixel aberr text-px-lg font-bold text-channel">{pad(i + 1)}</span>
              <h3 className="mt-4 text-title-sm">{s.title}</h3>
              <code className="mt-4 block truncate border border-line-strong bg-sunken px-3 py-2 font-mono text-[12px] text-ink">{s.code}</code>
              <p className="mt-4 text-body-sm text-ink-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Modules */}
      <section className={`${container} py-12`} aria-labelledby="modules">
        <SectionHead id="modules" title="pick your modules" note="Each one is a separate library that depends only on the core. Open a door to add it to your project, or switch to the list to see which games use each one.">
          <Tabs value={moduleView} onChange={setModuleView} tabs={[{ value: 'map', label: 'Dungeon' }, { value: 'list', label: 'List' }]} />
        </SectionHead>
        {moduleView === 'map' ? (
          <div className="mt-12">
            <Suspense fallback={<div className="skeleton h-96" />}>
              <ModuleDungeon modules={modules} />
            </Suspense>
          </div>
        ) : (
          <div className="mt-12 grid gap-px border border-line-strong bg-line-strong sm:grid-cols-2 lg:grid-cols-3">
            {modules.map((m) => (
              <Link key={m.slug} to={`/games?modules=${m.slug}`} className="group bg-surface px-4 py-3 transition-colors duration-fast ease-step hover:bg-raised">
                <span className="font-mono text-[14px] font-semibold text-ink group-hover:text-channel">{m.slug}</span>
                <span className="mt-1 block text-body-sm text-ink-muted">{m.description}</span>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Latest release + tutorials */}
      <section className={`${container} grid gap-12 py-12 lg:grid-cols-[1fr_1.4fr]`}>
        <div>
          <SectionHead title="latest release" />
          {latest ? (
            <article className="panel mt-8" data-channel="changelog">
              <div className="panel-head">
                <span className="pixel text-px-sm text-channel">{latest.version}</span>
                <span className="micro text-ink-faint">{formatDate(latest.releaseDate)}</span>
              </div>
              <div className="p-5">
                <h3 className="text-title">{latest.title}</h3>
                <Markdown className="mt-4 text-body-sm">{latest.body}</Markdown>
                <Link to="/changelog" className="btn-ghost -ml-3 mt-4">&gt; Full changelog</Link>
              </div>
            </article>
          ) : (
            <p className="log mt-8 text-ink-faint">{changelog.loading ? <>Loading<span className="spin" /></> : 'No releases on disk'}</p>
          )}
        </div>
        <div>
          <SectionHead title="start here">
            <Link to="/tutorials" className="btn-ghost">&gt; All tutorials</Link>
          </SectionHead>
          <div className="mt-8 grid gap-6 sm:grid-cols-2">
            {(tutorials.data || []).slice(0, 4).map((t) => <TutorialCard key={t.id} tutorial={t} />)}
          </div>
        </div>
      </section>
    </>
  );
}
