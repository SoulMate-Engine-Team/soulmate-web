/**
 * Fills an empty database with the starting data: engine modules, the core team (admins),
 * the six official demos, the starter tutorials and the changelog.
 * Downloads, reviews and comments start at zero and come from real use of the site.
 * Refuses to run on a database that already has users (use npm run db:reset to start over).
 */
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
  ['volkanzeki', 'Volkan Zeki', 'Team lead. Renderer, textures and graphics resources, resource manager, performance measurements, chunk rendering and management, FPS controller, world interactions, real-time and baked lighting, and a demo game.'],
  ['denizkilicoglu', 'Deniz Kılıçoğlu', 'Scene manager and its thread-safety tests, statement of work (SOW), website and a demo game.'],
  ['berksonmezates', 'Berk Sönmezateş', 'Input module, math library, clicker game tutorial and a demo game.'],
  ['ardagonuldinc', 'Arda Orçun Gönüldinç', 'Audio, resource manager, logger, hot reloading, file format system and a demo game.'],
  ['alarakilicarslan', 'Alara Başak Kılıçarslan', 'Color helpers, input module documentation, statement of work (SOW), website and a demo game.']
];

const REPO = 'https://github.com/SoulMate-Engine-Team/soulmate-engine-main';
const RELEASES = `${REPO}/releases/latest`;

// [title, tagline, description, modules, author username, status]
const OFFICIAL_DEMOS = [
  ['Minecraft', 'A voxel sandbox: break and place blocks in a 3D world.',
    '## About\nThe largest Soul-Mate demo. A chunked voxel world rendered in 3D with a first-person camera, block breaking and placing.\n\n## What it shows\n- 3D rendering with lighting\n- Mouse-look with a locked cursor\n- Physics and collision against voxels\n- Loading block textures through the resource manager and texture atlas',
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
  ['Snake', 'The classic, written in a few hundred lines of C#.',
    '## About\nClassic grid-based Snake. A good first read if you are new to the engine: the whole game fits in a handful of files.\n\n## What it shows\n- The game loop with a fixed tick\n- Keyboard events\n- Scene restart on game over',
    ['EngineCore', 'WindowManager', 'InputModule', 'RendererModule', 'SceneManager'],
    'denizkilicoglu', 'approved'],
  ['Clicker Game', 'An incremental clicker with upgrades.',
    '## About\nClick, earn, buy upgrades, repeat.\n\n## What it shows\n- Mouse input and buttons from the UI helpers\n- Text rendering for counters\n- Saving progress to a file',
    ['EngineCore', 'WindowManager', 'InputModule', 'RendererModule', 'UIHelpers', 'TextRendering'],
    'berksonmezates', 'approved'],
  ['Flappy Bird', 'A small Flappy Bird clone.',
    '## About\nA tiny side project: tap to flap between pipes.\n\n## What it shows\n- Importing only the modules a small 2D game needs\n- Simple collision',
    ['EngineCore', 'WindowManager', 'InputModule', 'RendererModule', 'MathLibrary'],
    'volkanzeki', 'approved']
];



const T = (strings) => strings.join('\n');

// [title, summary, difficulty, minutes, modules, author, content]
const TUTORIALS = [
  ['Your first window and a moving sprite', 'From an empty folder to a sprite you can move with the arrow keys, in your own IDE.', 'beginner', 20,
    ['EngineCore', 'WindowManager', 'InputModule', 'RendererModule'], 'alarakilicarslan', T([
      'Soul-Mate has no editor. You build games in the IDE you already use: Visual Studio, Rider or VS Code.',
      '',
      '> The code in this guide shows the shape of the API. Check the engine repository for exact names.',
      '',
      '## Create a project',
      '```bash',
      'dotnet new console -n MyFirstGame',
      'cd MyFirstGame',
      '```',
      '',
      '## Reference only the modules you need',
      'Add the engine projects to your solution and reference the core loop, window, input and renderer. Leave audio and physics out: they will not be loaded.',
      '',
      '## Write the game',
      '```csharp',
      'var engine = new EngineCore();',
      'engine.RegisterModule(new WindowManager(1280, 720, "My first game"));',
      'engine.RegisterModule(new InputModule());',
      'engine.RegisterModule(new RendererModule());',
      '',
      'var player = new Vector2(640, 360);',
      'const float speed = 240f;',
      '',
      'engine.OnUpdate += dt =>',
      '{',
      '    if (Input.IsKeyDown(Key.Right)) player.X += speed * dt;',
      '    if (Input.IsKeyDown(Key.Left))  player.X -= speed * dt;',
      '};',
      'engine.Run();',
      '```',
      '',
      '## Run it',
      '```bash',
      'dotnet run',
      '```',
      'A window opens and the arrow keys move the sprite.',
      '',
      '## Commit',
      'Your scene is plain C#, so `git diff` shows exactly what changed.'
    ])],
  ['Import only what you need', 'How the module manager loads the subsystems you list and nothing else.', 'beginner', 10,
    ['ModuleManager', 'EngineCore'], 'volkanzeki', T([
      'Every feature of Soul-Mate is an opt-in module. A game that only needs input and a window ships without the renderer or physics.',
      '',
      '## List your modules',
      '```csharp',
      'engine.RegisterModule(new WindowManager(800, 600, "Tiny"));',
      'engine.RegisterModule(new InputModule());',
      '```',
      '',
      '## Check the startup log',
      'The log lists each initialised module. Anything you did not register is not there.',
      '',
      '## Replace a module',
      'Modules depend on the core, not on each other, so you can swap one for your own implementation without touching the rest.'
    ])],
  ['Loading textures with the resource manager', 'Let the engine track GPU memory so you never leak a texture again.', 'intermediate', 25,
    ['ResourceManager', 'RendererModule', 'AssetImporter'], 'berksonmezates', T([
      'Textures, meshes and audio buffers live outside the .NET garbage collector. The resource manager tracks them for you.',
      '',
      '## Load a texture',
      '```csharp',
      'var texture = Resources.Load<Texture2D>("assets/player.png");',
      '```',
      '',
      '## Import a whole folder',
      '```csharp',
      'Resources.ImportDirectory("assets", recursive: true);',
      '```',
      '',
      '## Unload with the scene',
      'When a scene unloads, its resources are disposed and their GPU handles released.'
    ])],
  ['Entities, components and systems', 'Model game objects as data and behaviour as systems.', 'intermediate', 30,
    ['ECS', 'SceneManager', 'EngineCore'], 'ardagonuldinc', T([
      'ECS separates identity (entities), data (components) and behaviour (systems).',
      '',
      '## Define components',
      '```csharp',
      'public struct Position { public Vector2 Value; }',
      'public struct Velocity { public Vector2 Value; }',
      '```',
      '',
      '## Write a system',
      '```csharp',
      'public class MovementSystem : ISystem',
      '{',
      '    public void Update(World world, float dt)',
      '    {',
      '        foreach (var (pos, vel) in world.Query<Position, Velocity>())',
      '            pos.Value += vel.Value * dt;',
      '    }',
      '}',
      '```',
      '',
      '## Spawn entities',
      '```csharp',
      'var e = world.Create(new Position(), new Velocity { Value = new(50, 0) });',
      '```'
    ])],
  ['Tweak values while the game runs', 'Use hot reload to tune speed, colours and level data without restarting.', 'beginner', 15,
    ['HotReload', 'ResourceManager'], 'denizkilicoglu', T([
      'Soul-Mate supports .NET hot reload for code and its own reloader for files and resources.',
      '',
      '## Start with hot reload',
      '```bash',
      'dotnet watch run',
      '```',
      '',
      '## Change a constant',
      'Edit `speed` and save. The running game picks up the new value.',
      '',
      '## Mark a file for reload',
      '```csharp',
      'HotReloader.Watch("levels/level1.json");',
      '```',
      '',
      '## Know the limits',
      'Edits that .NET hot reload cannot apply, such as changing a type\'s fields, still need a restart.'
    ])],
  ['A zero-allocation game loop', 'Keep the garbage collector quiet so frame times stay flat.', 'advanced', 40,
    ['EngineCore', 'ECS', 'MathLibrary'], 'volkanzeki', T([
      'A GC pause in the middle of a frame shows up as a stutter. The engine core allocates 0 bytes per frame; here is how to keep your game code the same.',
      '',
      '## Measure first',
      '```csharp',
      'long before = GC.GetAllocatedBytesForCurrentThread();',
      '// run 1,000 frames',
      'long after = GC.GetAllocatedBytesForCurrentThread();',
      '```',
      '',
      '## Prefer structs and pre-allocated arrays',
      'Store components in contiguous arrays of structs. Avoid `new` inside `Update`.',
      '',
      '## Avoid hidden allocations',
      '- LINQ in hot paths',
      '- Closures that capture locals',
      '- String formatting every frame'
    ])],
  ['Write your own module', 'Add a custom subsystem without editing engine source.', 'advanced', 35,
    ['ModuleManager', 'EngineCore'], 'ardagonuldinc', T([
      'Anything the engine does through a module, you can do too.',
      '',
      '## Implement the interface',
      '```csharp',
      'public class AnalyticsModule : IModule',
      '{',
      '    public void Initialize(EngineCore engine) { }',
      '    public void Update(float dt) { }',
      '    public void Shutdown() { }',
      '}',
      '```',
      '',
      '## Register it',
      '```csharp',
      'engine.RegisterModule(new AnalyticsModule());',
      '```',
      '',
      '## Keep dependencies one-way',
      'Depend on the core only. Other modules should never need to know yours exists.'
    ])]
];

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

    const addGame = async ({ title, tagline, description, modules, author, status, official }) => {
      const r = await c.query(
        `INSERT INTO games (author_id, title, tagline, description, github_url, windows_url, linux_url, status, is_official, version)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING id`,
        [userIds[author], title, tagline, description, REPO, RELEASES, RELEASES, status, official, official ? '0.4.0' : '1.0.0']
      );
      const id = r.rows[0].id;
      for (const m of modules) await c.query('INSERT INTO game_modules VALUES ($1, $2)', [id, moduleIds[m]]);
      return id;
    };
    for (const [title, tagline, description, modules, author, status] of OFFICIAL_DEMOS) {
      await addGame({ title, tagline, description, modules, author, status, official: true });
    }

    for (const [title, summary, difficulty, minutes, modules, author, content] of TUTORIALS) {
      const r = await c.query(
        `INSERT INTO tutorials (author_id, title, summary, content, difficulty, estimated_minutes)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING id`,
        [userIds[author], title, summary, content, difficulty, minutes]
      );
      for (const m of modules) await c.query('INSERT INTO tutorial_modules VALUES ($1, $2)', [r.rows[0].id, moduleIds[m]]);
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