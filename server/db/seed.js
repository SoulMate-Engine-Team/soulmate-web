/**
 * Fills an empty database with the starting data: engine modules, the core team (admins),
 * the six official demos, the starter tutorials and the changelog.
 * Downloads, reviews and comments start at zero and come from real use of the site.
 * Refuses to run on a database that already has users (use npm run db:reset to start over).
 */
const fs = require('fs');
const path = require('path');
const bcrypt = require('bcryptjs');
const { pool, transaction } = require('../config/db');
const migrate = require('./migrate');


// Engine modules, taken from the Statement of Work (rename slugs to match your real namespaces)
const MODULES = [
  ['EngineCore', 'Engine core & game loop', 'Core', 'Fixed/variable-step game loop and engine lifetime.'],
  ['ModuleManager', 'Module manager', 'Core', 'Loads, initialises and terminates the modules you opt into.'],
  ['MathLibrary', 'Math library', 'Core', 'Vectors, matrices, quaternions and colour helpers shared by every module.'],
  ['WindowManager', 'Window manager', 'Platform', 'Creates the game window and handles vsync and resizing.'],
  ['InputModule', 'Input', 'Platform', 'Keyboard and mouse events plus polled key state.'],
  ['RendererModule', 'Renderer (OpenGL)', 'Graphics', 'Geometry, shaders and uniforms behind a replaceable graphics API abstraction.'],
  ['Lighting', 'Realtime lighting & shadows', 'Graphics', 'Dynamic lights and shadow maps.'],
  ['TextureAtlas', 'Texture atlas', 'Graphics', 'Packs sprites into atlases to cut draw calls.'],
  ['TextRendering', 'Text rendering', 'UI', 'Bitmap fonts and realtime text meshes.'],
  ['UIHelpers', 'UI helpers', 'UI', 'Buttons, panels and layout helpers for menus and HUDs.'],
  ['SceneManager', 'Scene manager', 'Gameplay', 'Code-first scenes and scene switching, optionally on its own thread.'],
  ['ECS', 'Entity Component System', 'Gameplay', 'Data-oriented entities, components and systems.'],
  ['PhysicsModule', 'Physics', 'Simulation', 'Rigid bodies, gravity and collision.'],
  ['AudioModule', '3D audio', 'Audio', 'Positional audio and streaming.'],
  ['ResourceManager', 'Resource manager', 'Assets', 'Tracks native/VRAM resources with auto-initialisation and disposal.'],
  ['AssetImporter', 'Asset importer', 'Assets', 'Imports textures, meshes and custom file formats from a folder.'],
  ['HotReload', 'Hot reload', 'Tooling', 'Reloads marked files and resources while the game runs.']
];

const CORE_TEAM = [
  ['volkanzeki', 'Volkan Zeki', 'Team lead. Core loop and ECS.'],
  ['denizkilicoglu', 'Deniz Kılıçoğlu', 'Rendering and the OpenGL pipeline.'],
  ['berksonmezates', 'Berk Sönmezateş', 'Audio and resource management.'],
  ['ardagonuldinc', 'Arda Orçun Gönüldinç', 'ECS benchmarks, CI and GitHub automation.'],
  ['alarakilicarslan', 'Alara Başak Kılıçarslan', 'Math library, UI helpers and 2D demos.']
];

// Engine repository. Replace the download links with direct release-asset links once you publish builds.
const REPO = 'https://github.com/SoulMate-Engine-Team/soulmate-engine-main';
const RELEASES = `${REPO}/releases/latest`;

// [title, tagline, description, modules, author username, status, source repo (optional, defaults to the engine repo)]
const OFFICIAL_DEMOS = [
  ['Nimecraft', 'A voxel sandbox: break and place blocks in a 3D world.',
    '## About\nThe largest Soul-Mate demo. A chunked voxel world rendered in 3D with a first-person camera, block breaking and placing.\n\n## What it shows\n- 3D rendering with lighting\n- Mouse-look with a locked cursor\n- Physics and collision against voxels\n- Loading block textures through the resource manager and texture atlas\n- Procedural world generation',
    ['EngineCore', 'ModuleManager', 'WindowManager', 'InputModule', 'RendererModule', 'Lighting', 'TextureAtlas', 'ECS', 'PhysicsModule', 'ResourceManager', 'AssetImporter', 'MathLibrary'],
    'volkanzeki', 'featured'],
  ['Ordinary Life', 'A slice-of-life game about an ordinary day.',
    '## About\nA small narrative game built entirely from C# scenes: no editor, every room and character is defined in code.\n\n## What it shows\n- Several scenes and transitions\n- UI helpers and text rendering for dialogue\n- Audio',
    ['EngineCore', 'ModuleManager', 'WindowManager', 'InputModule', 'RendererModule', 'SceneManager', 'UIHelpers', 'TextRendering', 'AudioModule', 'ResourceManager'],
    'alarakilicarslan', 'featured'],
  ['Rocket Game', 'Pilot a rocket and keep it in the air.',
    '## About\nA 2D arcade game about steering a rocket with thrust and gravity.\n\n## What it shows\n- Rigid-body physics with gravity\n- Polled keyboard input\n- 2D rendering',
    ['EngineCore', 'ModuleManager', 'WindowManager', 'InputModule', 'RendererModule', 'PhysicsModule', 'MathLibrary', 'AudioModule'],
    'ardagonuldinc', 'featured'],
  ['Snake', 'Classic Snake on a 20 x 20 grid, with five levels that get faster.',
    '## About\nSteer the snake with WASD or the arrow keys, eat apples and avoid the walls and your own tail. Every 5 apples the snake changes colour and speeds up; eat 25 to win. Apples are worth more points on higher levels.\n\n## Controls\n- **WASD / arrow keys**: steer\n- **P**: pause and resume\n- **Esc**: pause, or back to the menu\n- **Enter**: start or play again\n\n## What it shows\n- Grid movement on a fixed time step, independent of the frame rate\n- Rotating sprites and colour changes through sprite-sheet frames\n- On-screen text drawn with a bitmap font (a custom `IDrawable`)\n- Menu, pause, game-over and win screens built by changing `RendererModule.Drawables`\n\nRebuild it yourself with the **Build Snake from scratch** tutorial.',
    ['EngineCore', 'ModuleManager', 'WindowManager', 'InputModule', 'RendererModule'],
    'denizkilicoglu', 'approved', 'https://github.com/SoulMate-Engine-Team/sneyk-demo'],
  ['Clicker Game', 'Click, buy upgrades and let a robot click for you.',
    '## About\nClick the big button to earn points. Spend them on upgrades that give more points per click, and on an auto clicker that clicks for you: five levels, from every 5 seconds down to every second.\n\n## What it shows\n- Sprite-sheet buttons with normal, pressed, can\'t-afford and maxed states\n- Mouse input with round and rectangular hit tests, including high-DPI screens\n- Sound effects, one sound reused at different pitches\n- Timers driven by delta time\n\nBuild it yourself with the **Make your first game: a Clicker** tutorial.',
    ['EngineCore', 'ModuleManager', 'WindowManager', 'InputModule', 'RendererModule', 'AudioModule'],
    'berksonmezates', 'approved'],
  ['Flappy Bird', 'A small Flappy Bird clone.',
    '## About\nA tiny side project: tap to flap between pipes.\n\n## What it shows\n- Importing only the modules a small 2D game needs\n- Simple collision',
    ['EngineCore', 'WindowManager', 'InputModule', 'RendererModule', 'MathLibrary'],
    'volkanzeki', 'approved']
];



// Tutorials live as Markdown files in db/tutorials (one file per tutorial, sorted by file name).
// Each file starts with a small header:
//   ---
//   title: ...
//   summary: ...
//   difficulty: beginner | intermediate | advanced
//   minutes: 20
//   author: <core team username>
//   modules: RendererModule, InputModule
//   ---
const TUTORIALS_DIR = path.join(__dirname, 'tutorials');

function loadTutorials() {
  return fs
    .readdirSync(TUTORIALS_DIR)
    .filter((f) => f.endsWith('.md'))
    .sort()
    .map((file) => {
      const raw = fs.readFileSync(path.join(TUTORIALS_DIR, file), 'utf8').replace(/\r\n/g, '\n');
      const match = raw.match(/^---\n([\s\S]*?)\n---\n([\s\S]*)$/);
      if (!match) throw new Error(`${file}: missing the --- header block`);
      const meta = Object.fromEntries(
        match[1].split('\n').filter(Boolean).map((line) => {
          const i = line.indexOf(':');
          return [line.slice(0, i).trim(), line.slice(i + 1).trim()];
        })
      );
      for (const key of ['title', 'summary', 'difficulty', 'minutes', 'author']) {
        if (!meta[key]) throw new Error(`${file}: header is missing "${key}"`);
      }
      return {
        file,
        title: meta.title,
        summary: meta.summary,
        difficulty: meta.difficulty,
        minutes: Number(meta.minutes),
        author: meta.author,
        modules: (meta.modules || '').split(',').map((m) => m.trim()).filter(Boolean),
        content: match[2].trim() + '\n'
      };
    });
}

const CHANGELOG = [
  ['v0.4.0', 'Playable validation demo', '- First playable demo built only with the public API\n- Frame-time logging for the F1 performance criterion\n- Resource handle tracking in debug builds', '2026-11-22'],
  ['v0.3.0', 'Math library, resource manager and textures', '- Unified math structs across modules\n- Resource manager with auto-initialisation\n- Shader uniforms in the renderer\n- PNG/JPG texture importer', '2026-11-08'],
  ['v0.2.0', 'Engine core', '- Game loop and module manager\n- OpenGL renderer that draws simple shapes\n- Input module with events and polled state\n- Window manager', '2026-10-25']
];


async function seed() {
  await migrate();
  const { rows } = await pool.query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n > 0) {
    console.log('Database already has users. Run npm run db:reset to wipe it and seed again.');
    return;
  }

  const adminHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD || 'ChangeMe123!', 10);

  await transaction(async (c) => {
    const moduleIds = {};
    for (const [slug, name, category, description] of MODULES) {
      const r = await c.query(
        `INSERT INTO engine_modules (slug, name, category, description) VALUES ($1,$2,$3,$4)
         ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id`,
        [slug, name, category, description]
      );
      moduleIds[slug] = r.rows[0].id;
    }

    const userIds = {};
    const addUser = async ([username, displayName, bio], role, hash) => {
      const r = await c.query(
        `INSERT INTO users (username, email, password_hash, display_name, role, bio, github_url)
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        [username, `${username}@soulmate.dev`, hash, displayName, role, bio, null] // each member adds their GitHub link on their profile
      );
      userIds[username] = r.rows[0].id;
    };
    for (const u of CORE_TEAM) await addUser(u, 'admin', adminHash);

    const addGame = async ({ title, tagline, description, modules, author, status, official, github }) => {
      const r = await c.query(
        `INSERT INTO games (author_id, title, tagline, description, github_url, windows_url, linux_url, status, is_official, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [userIds[author], title, tagline, description, github || REPO, RELEASES, RELEASES, status, official, official ? '0.4.0' : '1.0.0']
      );
      const id = r.rows[0].id;
      for (const m of modules) await c.query('INSERT INTO game_modules VALUES ($1, $2)', [id, moduleIds[m]]);
      return id;
    };
    for (const [title, tagline, description, modules, author, status, github] of OFFICIAL_DEMOS) {
      await addGame({ title, tagline, description, modules, author, status, official: true, github });
    }

    for (const t of loadTutorials()) {
      if (!userIds[t.author]) throw new Error(`${t.file}: unknown author "${t.author}"`);
      const unknown = t.modules.filter((m) => !moduleIds[m]);
      if (unknown.length) throw new Error(`${t.file}: unknown module(s) ${unknown.join(', ')}`);
      const r = await c.query(
        `INSERT INTO tutorials (author_id, title, summary, content, difficulty, estimated_minutes)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [userIds[t.author], t.title, t.summary, t.content, t.difficulty, t.minutes]
      );
      for (const m of t.modules) await c.query('INSERT INTO tutorial_modules VALUES ($1, $2)', [r.rows[0].id, moduleIds[m]]);
    }

    for (const [version, title, body, date] of CHANGELOG) {
      await c.query(
        'INSERT INTO changelog_entries (version, title, body, release_date, created_by) VALUES ($1,$2,$3,$4,$5)',
        [version, title, body, date, userIds.volkanzeki]
      );
    }
  });

  console.log('Seed complete.');
  console.log(`Core team admins: <username>@soulmate.dev / ${process.env.SEED_ADMIN_PASSWORD ? '(SEED_ADMIN_PASSWORD)' : 'ChangeMe123!'}`);
}

if (require.main === module) {
  seed()
    .then(() => pool.end())
    .catch((err) => {
      console.error(err);
      process.exit(1);
    });
}

module.exports = seed;
