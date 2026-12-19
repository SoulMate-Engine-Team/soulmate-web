---
title: Spawn and remove objects while the game runs
summary: Keep bullets, enemies and pickups in lists and in RendererModule.Drawables at the same time, spawn them on timers with limits, and remove them without breaking your loops.
difficulty: intermediate
minutes: 20
author: volkanzeki
modules: RendererModule, EngineCore
---
Clicker has a fixed set of sprites. Asteroids creates and destroys objects all the time: a bullet every 0.15 seconds,
rocks that split in two. This guide is the pattern behind that, so you can use it for any game with things that come and go.

## Two lists, one rule

Every dynamic object lives in **two** lists:

| List | Why |
|---|---|
| Your own list (`List<Sprite> bullets`) | So your code can move it, test collisions and count it |
| `RendererModule.Drawables` | So the engine draws it |

**The rule: add to both, remove from both.** Missing the first gives you objects that don't move; missing the second
gives you objects that are invisible, or ghosts that stay on screen after they are gone.

Write it once, as two helpers:

```csharp
private void Spawn(Sprite sprite, List<Sprite> list)
{
    list.Add(sprite);
    RendererModule.Drawables.Add(sprite);
}

private void Despawn(Sprite sprite, List<Sprite> list)
{
    list.Remove(sprite);
    RendererModule.Drawables.Remove(sprite);
}
```

## When an object needs more than a sprite

A rock in Asteroids also needs to remember its size. Wrap the sprite in a small class:

```csharp
sealed class Asteroid(Sprite sprite, int frame)
{
    public Sprite Sprite { get; init; } = sprite;
    public int Frame { get; init; } = frame;
}

private readonly List<Asteroid> asteroids = [];
```

Add any per-object data here: health, a timer, points it is worth. `RendererModule.Drawables` gets `asteroid.Sprite`,
your list gets the whole `Asteroid`.

## Spawning on a timer, with a limit

Asteroids spawns a rock when there are fewer than 4 **and** at least 0.75 seconds have passed since the last one:

```csharp
private const int maxAsteroidCount = 4;
private const float spawnInterval = 0.75F;
private float spawnTimer = 0;

// in Update():
spawnTimer = MathF.Max(spawnTimer - dt, 0F);

if (asteroids.Count < maxAsteroidCount && spawnTimer <= 0)
{
    spawnTimer = spawnInterval;
    // create the rock, then add it to asteroids AND RendererModule.Drawables
}
```

The bullet cooldown is the same idea with a key press instead of a count:

```csharp
bulletCooldown = MathF.Max(bulletCooldown - dt, 0F);

if (input.IsKeyPressed(Key.Space) && bulletCooldown <= 0F)
{
    bulletCooldown = bulletCooldownMax;
    // create the bullet
}
```

**Always have a limit.** A maximum count, a cooldown or a lifetime stops a fast player (or a bug) from creating
thousands of objects and slowing the game to a crawl.

## Removing safely

C# does not let you change a list while a `foreach` is walking through it:

```csharp
foreach (var bullet in bullets)
{
    if (IsOffScreen(bullet))
    {
        bullets.Remove(bullet);    // InvalidOperationException: Collection was modified
    }
}
```

Three safe patterns:

**1. Loop over a copy.** `ToList()` makes a copy, so you can change the original:

```csharp
foreach (var bullet in bullets.Where(IsOffScreen).ToList())
{
    Despawn(bullet, bullets);
}
```

**2. Collect, then apply.** When one loop causes several kinds of change (remove a bullet, remove a rock, add two new
rocks), write them down and apply them after the loop. This is what Asteroids does:

```csharp
List<Asteroid> spawned = [];
List<Asteroid> destroyed = [];
List<Sprite> usedBullets = [];

foreach (var bullet in bullets)
{
    // ... find a hit, then:
    usedBullets.Add(bullet);
    destroyed.Add(hit);
    spawned.Add(piece1);
    spawned.Add(piece2);
}

foreach (var b in usedBullets) Despawn(b, bullets);
foreach (var a in destroyed) { asteroids.Remove(a); RendererModule.Drawables.Remove(a.Sprite); }
foreach (var a in spawned) { asteroids.Add(a); RendererModule.Drawables.Add(a.Sprite); }
```

New objects are added after the loop too, so they don't get tested (or moved) in the same frame they were born.

**3. Loop backwards by index.** Removing item `i` only shifts the items after it, which you have already visited:

```csharp
for (int i = bullets.Count - 1; i >= 0; i--)
{
    if (IsOffScreen(bullets[i]))
    {
        Despawn(bullets[i], bullets);
    }
}
```

## Draw order for new objects

New objects are added at the **end** of `RendererModule.Drawables`, so they are drawn on top of everything already
there. That is usually right for bullets and effects. If you have a HUD or a pause screen that must stay on top,
remove and re-add it after spawning, or rebuild the list in order when needed.

## Resetting the game

Because every object is in your lists and in `Drawables`, a full reset is clearing all of them and adding back what
the new round starts with. From Asteroids:

```csharp
asteroids.Clear();
bullets.Clear();
RendererModule.Drawables.Clear();
RendererModule.Drawables.Add(ship);
```

Reset the timers and counters (`points`, cooldowns, velocities) at the same time, or the new round inherits them.

## Lifetimes

Removing bullets at the screen edge works when they fly in straight lines. For objects that wrap or stop, give them a
lifetime instead:

```csharp
sealed class Bullet(Sprite sprite)
{
    public Sprite Sprite { get; } = sprite;
    public float Age;
}

// in Update():
foreach (var bullet in bullets) bullet.Age += dt;
foreach (var old in bullets.Where(b => b.Age > 0.9F).ToList())
{
    bullets.Remove(old);
    RendererModule.Drawables.Remove(old.Sprite);
}
```

## Checklist

- [ ] Every `Add` to your list has a matching `RendererModule.Drawables.Add`, and the same for `Remove`.
- [ ] Nothing is removed from a list inside a `foreach` over that same list.
- [ ] Every spawner has a limit: a count, a cooldown or a lifetime.
- [ ] A reset clears your lists, `Drawables`, timers and counters.
- [ ] Textures are loaded once in `Start()`; spawning only creates sprites from them.
