import { Link } from 'react-router-dom';
import HotReloadHero from '../components/home/HotReloadHero';
import GameCard from '../components/games/GameCard';
import TutorialCard from '../components/tutorials/TutorialCard';
import Markdown from '../components/ui/Markdown';
import { useAsync } from '../hooks/useAsync';
import { useModules } from '../hooks/useModules';
import { gameService } from '../services/gameService';
import { tutorialService } from '../services/tutorialService';
import { changelogService } from '../services/changelogService';
import { formatDate } from '../utils/format';

const STEPS = [
  { title: 'Clone and open in your IDE', code: 'git clone …/soulmate-engine', text: 'Visual Studio, Rider or VS Code. There is no separate editor to install.' },
  { title: 'Reference the modules you need', code: '<ProjectReference Include="InputModule" />', text: 'Leave out audio or physics and they are never loaded or shipped.' },
  { title: 'Build and run', code: 'dotnet run', text: 'Your scenes are C# files, so Git diffs, code review and CI just work.' }
];

export default function HomePage() {
  const games = useAsync(() => gameService.list({ official: true, sort: 'featured' }), []);
  const tutorials = useAsync(() => tutorialService.list({ difficulty: 'beginner', sort: 'difficulty' }), []);
  const changelog = useAsync(() => changelogService.list(), []);
  const modules = useModules();
  const latest = changelog.data?.[0];

  return (
    <>
      {/* Hero */}
      <section className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:px-6 sm:pt-20">
        <div className="max-w-3xl">
          <h1 className="text-5xl font-extrabold leading-[1.02] sm:text-7xl">Your IDE is the editor.</h1>
          <p className="mt-6 max-w-2xl text-lg text-paper-muted">
            Soul-Mate is a modular game engine for .NET. Scenes, entities and behaviour live in plain C# files, and you import
            only the modules your game uses. Change a number below and watch the running game pick it up.
          </p>
        </div>
        <div className="mt-10">
          <HotReloadHero />
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/games" className="btn-primary px-5 py-2.5 text-base">Play the demos</Link>
          <Link to="/tutorials" className="btn-secondary px-5 py-2.5 text-base">Start the first tutorial</Link>
        </div>
      </section>

      {/* Official demos */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-3xl font-bold">Built by the core team</h2>
            <p className="mt-1 text-paper-muted">Six games made only with the public API. Download them for Windows or Linux and read the source.</p>
          </div>
          <Link to="/games" className="link hidden shrink-0 sm:block">All games</Link>
        </div>
        <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {(games.data || []).slice(0, 6).map((g) => <GameCard key={g.id} game={g} />)}
          {games.loading && Array.from({ length: 3 }).map((_, i) => <div key={i} className="h-72 animate-pulse rounded-xl bg-ink-850" />)}
        </div>
      </section>

      {/* Workflow: a real sequence, so it is numbered */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-3xl font-bold">From clone to running game</h2>
        <ol className="mt-8 grid gap-px overflow-hidden rounded-xl border border-ink-700 bg-ink-700 md:grid-cols-3">
          {STEPS.map((s, i) => (
            <li key={s.title} className="bg-ink-850 p-6">
              <span className="font-display text-4xl font-extrabold text-lilac-400/50">{i + 1}</span>
              <h3 className="mt-2 text-lg font-bold">{s.title}</h3>
              <code className="mt-3 block truncate rounded-md bg-ink-950 px-3 py-2 font-mono text-xs text-amber-300">{s.code}</code>
              <p className="mt-3 text-sm text-paper-muted">{s.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* Modules */}
      <section className="mx-auto max-w-6xl px-4 py-12 sm:px-6">
        <h2 className="text-3xl font-bold">Pick your modules</h2>
        <p className="mt-1 max-w-2xl text-paper-muted">Each one is a separate library that depends only on the core. Choose one to see the games that use it.</p>
        <div className="mt-6 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map((m) => (
            <Link key={m.slug} to={`/games?modules=${m.slug}`} className="group rounded-lg border border-ink-700 px-4 py-3 hover:border-lilac-400/60 hover:bg-ink-850">
              <span className="font-mono text-sm text-lilac-300 group-hover:text-lilac-200">{m.slug}</span>
              <span className="mt-0.5 block text-sm text-paper-muted">{m.description}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Latest release + tutorials */}
      <section className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:px-6 lg:grid-cols-[1fr_1.4fr]">
        <div>
          <h2 className="text-3xl font-bold">Latest release</h2>
          {latest ? (
            <article className="panel mt-6 p-6">
              <div className="flex items-baseline justify-between gap-3">
                <span className="font-mono text-amber-400">{latest.version}</span>
                <span className="text-sm text-paper-faint">{formatDate(latest.releaseDate)}</span>
              </div>
              <h3 className="mt-2 text-xl font-bold">{latest.title}</h3>
              <Markdown className="mt-3 text-sm">{latest.body}</Markdown>
              <Link to="/changelog" className="link mt-4 inline-block text-sm">Full changelog</Link>
            </article>
          ) : (
            <p className="mt-6 text-paper-muted">{changelog.loading ? 'Loading…' : 'No releases yet.'}</p>
          )}
        </div>
        <div>
          <h2 className="text-3xl font-bold">Start here</h2>
          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            {(tutorials.data || []).slice(0, 4).map((t) => <TutorialCard key={t.id} tutorial={t} />)}
          </div>
        </div>
      </section>
    </>
  );
}
