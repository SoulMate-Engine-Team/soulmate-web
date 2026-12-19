---
title: Build Asteroids from scratch
summary: Recreate the Asteroids demo: a ship with thrust, friction and screen wrapping, bullets with a cooldown, rocks from a texture atlas that split when shot, collisions and sound.
difficulty: intermediate
minutes: 120
author: ardagonuldinc
modules: EngineCore, WindowManager, RendererModule, InputModule, AudioModule, TextureAtlas
---
In this tutorial you rebuild the **Asteroids** demo step by step. The original is in the public repository
[SoulMate-Engine-Team/astroids-demo](https://github.com/SoulMate-Engine-Team/astroids-demo); the whole game is one
file, `asteroids/Asteroids.cs`, of about 330 lines.

**What you will build**

- A ship that turns, thrusts, drifts and slowly stops, with a flame when the engine is on
- Leaving one edge of the screen brings you back on the opposite edge
- Bullets with a fire rate limit and a sound
- Rocks that spawn around you, fly across the screen and split in two when shot, until they are small enough to destroy
- Game over when a rock hits the ship, and a score in the window title

**What you will learn** (on top of Clicker and Snake)

- Moving with **vectors**: velocity, acceleration, friction, a speed limit
- Turning an angle into a direction with `Vector2.OnUnitCircle`
- Cutting a sprite sheet into tiles with **`TextureAtlas`**
- Keeping many objects (bullets, rocks) in lists and in `RendererModule.Drawables` at the same time
- Changing a list safely while you loop over it
- Box and circle **collision**

> New to SoulMate? Do **Make your first game: a Clicker** first. **Moving with vectors** and **Texture atlases**
> explain two of the topics here in more depth.

## How the game is put together

Everything happens in `Update()`, every frame, in this order:

```text
1. measure dt, count down the timers
2. read the keyboard
3. move the ship (turn, thrust, friction, speed limit, wrap)
4. fire a bullet if Space is held and the cooldown is over
5. spawn a rock if there are fewer than 4
6. remove bullets that left the screen
7. move bullets, check bullet x rock hits, split or destroy rocks
8. move rocks, check rock x ship hits (game over)
9. show the score
```

There are three kinds of objects:

| Object | Stored in | Art |
|---|---|---|
| The ship | one `Sprite` field | `spaceship_spritesheet.png`, 2 frames of 16 x 27: engine off, engine on |
| Bullets | `List<Sprite>` | `bullet.png`, 2 x 4 pixels |
| Rocks | `List<Asteroid>` (a sprite + its size) | `asteroids_spritesheet.png`, 6 tiles of 82 x 75 |

The rock sheet holds **three sizes, two shapes each**:

```text
tile:   0       1       2       3       4       5
size:   large   large   medium  medium  small   small
```

A rock is spawned as tile 1 or 2. When it is shot it splits into two rocks of the **next** tile, so a rock goes
1 → 2 → 3 → 4 → 5, and a tile 5 rock is destroyed for good. Smaller rocks also fly faster.

## Set up the project

Create the project as in **Set up a game project**, with the window from the demo:

```bash
mkdir asteroids-game
cd asteroids-game
git init
git submodule add -b development https://github.com/SoulMate-Engine-Team/soulmate-engine-main.git soulmate-engine-main
dotnet new console -o asteroids
dotnet new gitignore
```

`asteroids/Asteroids.csproj`:

```xml
<Project Sdk="Microsoft.NET.Sdk">
  <PropertyGroup>
    <OutputType>Exe</OutputType>
    <TargetFramework>net11.0</TargetFramework>
    <ImplicitUsings>enable</ImplicitUsings>
    <Nullable>enable</Nullable>
    <AllowUnsafeBlocks>true</AllowUnsafeBlocks>
  </PropertyGroup>
  <ItemGroup>
    <ProjectReference Include="..\soulmate-engine-main\soulmate-engine-main.csproj" />
    <None Update="resources\**\*" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

Copy the `resources` folder from the [demo repository](https://github.com/SoulMate-Engine-Team/astroids-demo/tree/main/asteroids/resources)
into `asteroids/resources`: `spaceship_spritesheet.png`, `asteroids_spritesheet.png`, `bullet.png`, `fire.wav` and `explode.wav`.

`asteroids/Program.cs`:

```csharp
using SoulMate;
using SoulMate.Modules;
using AsteroidsGame;
using Silk.NET.Windowing;

ModuleManager.UseDefaults();
EngineCore.Run(new Asteroids(), WindowOptions.Default with
{
    Size = new(1200, 1000),
    WindowBorder = WindowBorder.Fixed
});
```

## The ship on screen

`asteroids/Asteroids.cs`, the starting point:

```csharp
using System.Diagnostics;
using Silk.NET.Input;
using Silk.NET.OpenGL;
using Silk.NET.Windowing;
using SoulMate;
using SoulMate.Graphics;
using SoulMate.Graphics.Resources.Global;
using SoulMate.Logging;
using SoulMate.Mathematics;
using SoulMate.Modules;
using SoulMate.Modules.Audio;

namespace AsteroidsGame;

public sealed class Asteroids : GameLogic
{
    private Texture2D shipSpriteSheet = null!;
    private Sprite ship = null!;
    private readonly Stopwatch frameTimer = Stopwatch.StartNew();

    public override void Start()
    {
        WindowManager.GameWindow!.Center();
        GraphicsEnvironment.GetAPI().EnableCapability(EnableCap.Blend);
        GraphicsEnvironment.GetAPI().BlendFunc();

        var basePath = Path.Combine(AppContext.BaseDirectory, "resources");

        using (var log = new ScopedLog("load sprites"))
        {
            shipSpriteSheet = Texture2D.FromFile(Path.Combine(basePath, "spaceship_spritesheet.png"));
        }
        shipSpriteSheet.MagFilter = TextureMagFilter.Nearest;   // pixel art: keep it sharp
        shipSpriteSheet.MinFilter = TextureMinFilter.Nearest;

        ship = new Sprite(shipSpriteSheet)
        {
            Position = new(500, 400),
            Rotation = MathF.PI / 4,               // 45 degrees, pointing up-right
            Size = new Vector2(16, 27) * 3         // one frame is 16 x 27, drawn 3x bigger
        };
        ship.SetFrame(0, 0, 16, 27);              // frame 0: engine off

        RendererModule.Drawables.Add(ship);
        frameTimer.Restart();
    }

    public override void Update()
    {
        var dt = (float)frameTimer.Elapsed.TotalSeconds;
        frameTimer.Restart();
    }

    public override void Terminate() { }
}
```

Run it with `dotnet run --project asteroids`. The ship sits at an angle near the top-left of the window.

`new Vector2(16, 27) * 3` keeps the art's proportions while scaling it, and drawing at a whole multiple (3x)
keeps every pixel the same size.

## Turning

Rotation is in **radians**, and the ship's art points **up** at rotation 0. Turning is just changing
`ship.Rotation` by a speed (radians per second) times `dt`:

```csharp
private const float rotationSpeed = 5;    // radians per second (about 286 degrees per second)
```

In `Update()`, after `dt`:

```csharp
var input = InputModule.Instance;

if (input.IsKeyPressed(Key.A) || input.IsKeyPressed(Key.Left))
{
    ship.Rotation -= rotationSpeed * dt;
}
if (input.IsKeyPressed(Key.D) || input.IsKeyPressed(Key.Right))
{
    ship.Rotation += rotationSpeed * dt;
}
```

Multiplying by `dt` makes the ship turn at the same speed on every computer (see **The game loop**).

## Thrust, friction and a speed limit

This is the heart of the game's feel. The ship has a **velocity**: a vector that says how many pixels per second it
moves, and in which direction. Thrust **adds** to the velocity in the direction the ship points; friction slowly
**removes** speed; the position moves by the velocity every frame.

Constants and a field:

```csharp
private const float shipAcceleration = 500;   // pixels per second, gained every second of thrust
private const float friction = 100;           // speed lost per second when coasting
private const float brakeDeceleration = 600;  // extra speed lost per second while braking
private const float maxShipSpeed = 600;       // pixels per second

private Vector2 shipVelocity;
```

First we need "the direction the ship points" as a vector of length 1. `Vector2.OnUnitCircle(angle)` gives the point
on a circle of radius 1 at that angle. Angle 0 on that circle points **right**, but our art points **up** at
rotation 0, so we subtract 90 degrees:

```csharp
private static Vector2 Forward(float rotation)
{
    return Vector2.OnUnitCircle(rotation - float.DegreesToRadians(90));
}
```

(The demo writes this expression out each time; a helper keeps it in one place.)

Then, in `Update()`:

```csharp
bool thrusting = input.IsKeyPressed(Key.W) || input.IsKeyPressed(Key.Up);
bool braking = input.IsKeyPressed(Key.S) || input.IsKeyPressed(Key.Down);

if (thrusting)
{
    shipVelocity += Forward(ship.Rotation) * (shipAcceleration * dt);
}

// Work with the speed (the length of the velocity), then put the direction back.
float speed = shipVelocity.Length;
float deceleration = friction + (braking ? brakeDeceleration : 0F);
speed = MathF.Max(0F, speed - deceleration * dt);   // never below 0
speed = MathF.Min(speed, maxShipSpeed);             // never above the limit
shipVelocity = speed > 0F ? shipVelocity.Normalized * speed : Vector2.Zero;

ship.Position += shipVelocity * dt;

// frame 1 (x = 16) shows the flame
ship.SetFrame(thrusting ? 16 : 0, 0, 16, 27);
```

Run it and fly around. Things to notice:

- **The ship drifts.** Thrusting changes the velocity, not the position directly, so turning doesn't change where
  you are going until you thrust again. That is what makes Asteroids feel like space.
- **Speed vs. direction.** `Length` is the speed; `Normalized` is the direction with length 1. Friction and the
  limit change only the speed, and `Normalized * speed` rebuilds the vector with the same direction.
- **The zero check.** A vector of length 0 has no direction, so normalizing it is undefined. The demo calls
  `Normalized` unconditionally; the `speed > 0F` check makes sure a stopped ship always gets an exact `Vector2.Zero`.

Try different numbers: `friction = 0` is real space physics (you never stop), a big `shipAcceleration` makes it twitchy.

## Wrapping around the screen

When the ship leaves one side of the window it should come back on the other:

```csharp
private static void WrapSpritePosition(Sprite sprite)
{
    var wnd = WindowManager.GameWindow!;
    float x = sprite.Position.X;
    float y = sprite.Position.Y;

    if (x < 0) x = wnd.Size.X;
    else if (x > wnd.Size.X) x = 0;

    if (y < 0) y = wnd.Size.Y;
    else if (y > wnd.Size.Y) y = 0;

    sprite.Position = new Vector2(x, y);
}
```

Call `WrapSpritePosition(ship);` right after moving the ship. The rocks will use it too.

> The demo changes `sprite.Position.X` directly. Building a new `Vector2` and assigning it, as above, works the same and
> doesn't depend on how the engine stores `Position`.

## Shooting

Bullets are short-lived sprites. We keep them in a list (to move them and test collisions) **and** in
`RendererModule.Drawables` (to draw them). Whenever one goes away, it must leave both.

```csharp
private Texture2D bulletSprite = null!;
private readonly List<Sprite> bullets = [];

private const float bulletSpeed = 1000;        // pixels per second
private const float bulletCooldownMax = 0.15F; // at most ~6.7 shots per second
private float bulletCooldown = bulletCooldownMax;
```

Load the texture in `Start()` next to the ship (with the same `Nearest` filters):

```csharp
bulletSprite = Texture2D.FromFile(Path.Combine(basePath, "bullet.png"));
```

At the top of `Update()`, right after `dt`, count the cooldown down:

```csharp
bulletCooldown = MathF.Max(bulletCooldown - dt, 0F);
```

Fire while Space is **held** and the cooldown is over:

```csharp
if (input.IsKeyPressed(Key.Space) && bulletCooldown <= 0F)
{
    bulletCooldown = bulletCooldownMax;
    Sprite bullet = new(bulletSprite)
    {
        // start at the ship's nose: half the ship's diagonal, in the direction it points
        Position = ship.Position + Forward(ship.Rotation) * ship.Size.Length / 2,
        Rotation = ship.Rotation
    };
    bullet.Size *= 3;              // a new sprite starts at its texture's size (2 x 4); make it 6 x 12
    bullets.Add(bullet);
    RendererModule.Drawables.Add(bullet);
}
```

Holding the key gives automatic fire at the cooldown rate. Using `WasPressedThisFrame` instead would mean one shot per press.

Move bullets in a straight line along their own rotation, and remove the ones that left the screen:

```csharp
var wnd = WindowManager.GameWindow!;

foreach (var bullet in bullets)
{
    bullet.Position += bulletSpeed * dt * Forward(bullet.Rotation);
}

// Copy the matching bullets with ToList() first: you can't remove from a list while looping over it.
foreach (var bullet in bullets.Where(b => IsOffScreen(b, wnd)).ToList())
{
    bullets.Remove(bullet);
    RendererModule.Drawables.Remove(bullet);
}
```

```csharp
private static bool IsOffScreen(Sprite s, IWindow wnd)
{
    return s.Position.X < -s.Size.X || s.Position.Y < -s.Size.Y ||
           s.Position.X > wnd.Size.X + s.Size.X || s.Position.Y > wnd.Size.Y + s.Size.Y;
}
```

The margin of one sprite size lets a bullet leave the screen completely before it is removed.
Bullets don't wrap; that would fill the screen with your own shots.

## Sound

Add the audio engine and two sounds, as in **Play sound effects**:

```csharp
private AudioEngine engine = null!;
private AudioBuffer fireBuffer = null!;
private AudioBuffer explodeBuffer = null!;
```

In `Start()`:

```csharp
using (var log = new ScopedLog("init audio engine"))
{
    engine = AudioModule.Instance.CreateEngine();
}
using (var log = new ScopedLog("load sfx"))
{
    fireBuffer = engine.LoadBytesToBuffer(File.ReadAllBytes(Path.Combine(basePath, "fire.wav")));
    explodeBuffer = engine.LoadBytesToBuffer(File.ReadAllBytes(Path.Combine(basePath, "explode.wav")));
}
engine.Volume = 0.1F;
```

`LoadBytesToBuffer` loads a sound from bytes already in memory. Here they come from a file, so `LoadFileToBuffer`
would do the same job, but the bytes version also works for sounds embedded in the program or downloaded at runtime.

At the top of `Update()`: `engine.DrainOneShotQueue();`. When firing: `engine.PlayOneShot(fireBuffer);` (no settings
means the original pitch).

Free everything in `Terminate()`:

```csharp
public override void Terminate()
{
    fireBuffer.Dispose();
    explodeBuffer.Dispose();
    engine.Dispose();
}
```

(The demo forgets `explodeBuffer.Dispose()`. It doesn't matter much when the program is about to exit anyway, but
it is a good habit: everything you load, you free.)

## Rocks from a texture atlas

The six rocks share one image. A **`TextureAtlas`** cuts a sheet into equal tiles and hands you a ready sprite for any tile:

```csharp
private TextureAtlas asteroidAtlas = null!;
```

In `Start()`:

```csharp
var asteroidSpriteSheet = Texture2D.FromFile(Path.Combine(basePath, "asteroids_spritesheet.png"));
asteroidAtlas = new(asteroidSpriteSheet, new(82, 75));    // tiles of 82 x 75 pixels
asteroidAtlas.Texture.MagFilter = TextureMagFilter.Nearest;
asteroidAtlas.Texture.MinFilter = TextureMinFilter.Nearest;
```

Now `asteroidAtlas[2, 0]` is a **new** sprite showing tile column 2, row 0, and `asteroidAtlas.TileCount` is the
number of tiles (6). No `SetFrame` maths needed. See **Texture atlases** for more.

A rock needs to remember its tile (its size), so we wrap the sprite in a small class above `Asteroids`:

```csharp
sealed class Asteroid(Sprite sprite, int frame)
{
    public Sprite Sprite { get; init; } = sprite;
    public int Frame { get; init; } = frame;
}
```

```csharp
private static readonly Random rnd = new();
private readonly List<Asteroid> asteroids = [];

private const int maxAsteroidCount = 4;
private const float maxAsteroidSpawnTimer = 0.75F;   // at most one new rock every 0.75 s
private const float asteroidSpeed = 150;
private float asteroidSpawnTimer = 0;
```

Count the spawn timer down next to the bullet cooldown:

```csharp
asteroidSpawnTimer = MathF.Max(asteroidSpawnTimer - dt, 0F);
```

### Spawning

New rocks appear on a **ring around the ship**: not too close (unfair) and not too far (boring). The demo uses a ring
between 2 and 2.5 times the ship's diagonal:

```csharp
if (asteroids.Count < maxAsteroidCount && asteroidSpawnTimer <= 0)
{
    asteroidSpawnTimer = maxAsteroidSpawnTimer;

    float distance = RandomBetween(ship.Size.Length * 2F, ship.Size.Length * 2.5F);
    float angle = rnd.NextSingle() * MathF.Tau;                 // any direction around the ship

    int frame = rnd.Next(1, 3);                                  // tile 1 or 2
    Sprite rock = asteroidAtlas[frame, 0];
    rock.Position = ship.Position + distance * Forward(angle);

    // Fly roughly sideways past the ship: 90 degrees from "away", give or take 60 degrees
    const float spread = MathF.PI / 3;
    rock.Rotation = angle + MathF.PI / 2 + (rnd.NextSingle() * 2 - 1) * spread;

    asteroids.Add(new Asteroid(rock, frame));
    RendererModule.Drawables.Add(rock);
}
```

```csharp
private static float RandomBetween(float min, float max)
{
    return min + rnd.NextSingle() * (max - min);
}
```

`MathF.Tau` is a full circle (2 x PI). `rnd.Next(1, 3)` returns 1 or 2 (the upper bound is excluded).

### Moving

Each rock flies in the direction of its rotation; smaller rocks (higher tiles) fly faster:

```csharp
foreach (var asteroid in asteroids)
{
    asteroid.Sprite.Position += asteroidSpeed * dt * MathF.Sqrt(asteroid.Frame + 1) * Forward(asteroid.Sprite.Rotation);
    WrapSpritePosition(asteroid.Sprite);
}
```

The square root makes the speed grow gently: tile 1 moves at 1.4x the base speed, tile 5 at 2.4x.

Run it: up to four rocks drift around you, wrapping at the edges. They can't hurt you yet.

## Shooting rocks: collision and splitting

First, a test for "do these two sprites overlap?". The demo treats each sprite as an **axis-aligned box** (a
rectangle that is not rotated) around its center:

```csharp
private static bool SpriteIntersecting(Sprite a, Sprite b)
{
    var ha = a.Size / 2;
    var hb = b.Size / 2;
    return !(a.Position.X - ha.X > b.Position.X + hb.X ||   // a is completely right of b
             a.Position.X + ha.X < b.Position.X - hb.X ||   // a is completely left of b
             a.Position.Y + ha.Y < b.Position.Y - hb.Y ||   // a is completely above b
             a.Position.Y - ha.Y > b.Position.Y + hb.Y);    // a is completely below b
}
```

Two boxes overlap unless one is entirely to one side of the other. That is all the test says.

Now the collision step. We will **remove** bullets and rocks and **add** new rocks, but we can't change the lists
while looping over them. So we write down what should change, and apply it after the loop:

```csharp
private const int pointsPerHit = 75;
private int points = 0;
```

```csharp
List<Asteroid> spawned = [];
List<Asteroid> destroyed = [];
List<Sprite> usedBullets = [];

foreach (var bullet in bullets)
{
    var hit = asteroids.FirstOrDefault(a => !destroyed.Contains(a) && SpriteIntersecting(bullet, a.Sprite));
    if (hit is null)
    {
        continue;
    }

    usedBullets.Add(bullet);
    destroyed.Add(hit);
    points += pointsPerHit;
    engine.PlayOneShot(explodeBuffer);

    // The last tile is the smallest rock: it is destroyed. Any other rock splits into two of the next tile.
    if (hit.Frame < asteroidAtlas.TileCount - 1)
    {
        spawned.Add(SplitPiece(hit, +MathF.PI / 8));    // one piece turns 22.5 degrees left ...
        spawned.Add(SplitPiece(hit, -MathF.PI / 8));    // ... the other 22.5 degrees right
    }
}

foreach (var bullet in usedBullets)
{
    bullets.Remove(bullet);
    RendererModule.Drawables.Remove(bullet);
}
foreach (var asteroid in destroyed)
{
    asteroids.Remove(asteroid);
    RendererModule.Drawables.Remove(asteroid.Sprite);
}
foreach (var asteroid in spawned)
{
    asteroids.Add(asteroid);
    RendererModule.Drawables.Add(asteroid.Sprite);
}
```

```csharp
private Asteroid SplitPiece(Asteroid parent, float turn)
{
    int frame = parent.Frame + 1;
    float angle = parent.Sprite.Rotation + turn;

    Sprite piece = asteroidAtlas[frame, 0];
    piece.Position = parent.Sprite.Position + Forward(angle);
    piece.Rotation = angle;
    return new Asteroid(piece, frame);
}
```

Put this block **after** moving the bullets and **before** moving the rocks.

The `!destroyed.Contains(a)` check stops two bullets in the same frame from both hitting the same rock (and splitting it twice).

> **Two differences from the demo.** In the demo, a bullet that destroys a *smallest* rock is not removed, so it
> flies on and can destroy more. And points are only given for splits (75 per new piece), so the smallest rocks are
> worth nothing. Here every hit uses up the bullet and scores the same. Change it back if you prefer the original rules.

## Game over

A rock touching the ship ends the round. Extend the rock-moving loop:

```csharp
bool gameOver = false;
foreach (var asteroid in asteroids)
{
    asteroid.Sprite.Position += asteroidSpeed * dt * MathF.Sqrt(asteroid.Frame + 1) * Forward(asteroid.Sprite.Rotation);
    WrapSpritePosition(asteroid.Sprite);
    gameOver |= SpriteIntersecting(ship, asteroid.Sprite);
}

if (gameOver)
{
    ship.Position = new Vector2(wnd.Size.X, wnd.Size.Y) / 2;   // back to the middle
    shipVelocity = Vector2.Zero;
    points = 0;
    asteroids.Clear();
    bullets.Clear();
    RendererModule.Drawables.Clear();
    RendererModule.Drawables.Add(ship);                        // the only thing left on screen
}
```

`|=` means "becomes true if any rock hits". We still finish moving every rock, then reset once.

Resetting is easy because of how the game is built: every object lives in one of our lists **and** in `Drawables`,
so clearing all of them and re-adding the ship is a complete restart.

Finally, the score. There is no text renderer yet, so like the Clicker it goes in the window title:

```csharp
wnd.Title = $"Points {points}";
```

Your game is complete. Compare it with
[Asteroids.cs](https://github.com/SoulMate-Engine-Team/astroids-demo/blob/main/asteroids/Asteroids.cs).

## Fairer hitboxes

Play for a while and you will notice small rocks hit you from too far away. The reason is in the atlas: **every tile
is 82 x 75**, so every rock sprite is 82 x 75, and the box test uses the sprite size. A small rock's drawing fills only
the middle of its tile. The ship's box is also larger than its triangle, and it doesn't rotate with the ship.

A circle per object fixes all of that. Measure how big each tile's drawing really is (from the image) and use
those radii:

```csharp
// Radius of the visible rock in each tile: large, large, medium, medium, small, small
private static readonly float[] asteroidRadius = [37, 37, 27, 27, 17, 17];
private const float shipRadius = 24;      // half the ship's width at 3x scale (48 px)
private const float bulletRadius = 4;

private static bool CirclesTouch(Vector2 a, float ra, Vector2 b, float rb)
{
    var d = a - b;
    float r = ra + rb;
    return d.X * d.X + d.Y * d.Y <= r * r;     // compare squared distances: no square root needed
}
```

Then use, for bullets:

```csharp
var hit = asteroids.FirstOrDefault(a => !destroyed.Contains(a) &&
    CirclesTouch(bullet.Position, bulletRadius, a.Sprite.Position, asteroidRadius[a.Frame]));
```

and for the ship:

```csharp
gameOver |= CirclesTouch(ship.Position, shipRadius, asteroid.Sprite.Position, asteroidRadius[asteroid.Frame]);
```

Circles don't care about rotation, which suits round-ish rocks and a spinning ship. **Collision detection** compares
the different shapes in detail.

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| `FileNotFoundException` for a `.png` or `.wav` | Copy the demo's `resources` into `asteroids/resources` and keep the `None Update` line in the `.csproj`. |
| The ship moves without thrust after a reset | Reset `shipVelocity` to `Vector2.Zero` too, not only the position. |
| The ship flies sideways | The `- 90 degrees` in `Forward` is missing: the art points up, `OnUnitCircle(0)` points right. |
| Rocks or bullets stay on screen after they were removed | They were removed from the list but not from `RendererModule.Drawables` (or the other way round). |
| `InvalidOperationException: Collection was modified` | You added or removed list items inside a `foreach` over that list. Collect changes and apply them after the loop. |
| One rock splits into four | Two bullets hit it in the same frame. Skip rocks already in `destroyed`. |
| Small rocks hit you from a distance | The box test uses the full 82 x 75 tile. Use the circle hitboxes. |
| The ship is blurry | Set `Nearest` filtering on every texture, including `asteroidAtlas.Texture`. |
| No sound | `engine.DrainOneShotQueue()` must run at the top of every `Update()`. |

## Challenges

1. **Lives.** Give the player 3 lives. After a hit, put the ship back in the middle and make it invulnerable for 2 seconds.
2. **Safe respawn.** After game over, don't spawn rocks within 300 pixels of the middle for the first seconds.
3. **Waves.** Raise `maxAsteroidCount` by 1 every 1000 points.
4. **Bullet lifetime.** Remove bullets after 0.9 seconds instead of at the screen edge, and let them wrap.
5. **Hyperspace.** Press Shift to jump to a random position (with a 5 second cooldown).
6. **HUD.** Copy `BitmapText` from **Draw text with a bitmap font** and show the score on screen instead of in the title.
7. **High score.** Keep the best score with the `SaveModule` from **Write your own engine module**.
