---
title: Moving with vectors
summary: Positions, directions and velocities with Vector2: angles to directions and back, speed and direction, acceleration, friction, speed limits and screen wrapping, taken from the Asteroids and Snake demos.
difficulty: beginner
minutes: 25
author: alarakilicarslan
modules: MathLibrary, RendererModule
---
Almost everything that moves in a game is a **vector**: a pair of numbers `(x, y)`. SoulMate's `Vector2` lives in
`SoulMate.Mathematics`. This guide collects the vector maths the official demos use, so you can reuse it.

```csharp
using SoulMate.Mathematics;
```

## One type, three meanings

| A `Vector2` used as... | Example | Unit |
|---|---|---|
| a **position** | `ship.Position = new Vector2(600, 500)` | pixels from the top-left |
| a **direction** | `new Vector2(0, -1)` (up) | none, length 1 |
| a **velocity** | `shipVelocity = new Vector2(120, 0)` | pixels per second |

Screen coordinates start at the **top-left**, X grows right and **Y grows down**, so "up" is `(0, -1)`.

## The operations

```csharp
Vector2 a = new(3, 4);
Vector2 b = new(1, 2);

var sum = a + b;            // (4, 6)        move by an offset
var diff = a - b;           // (2, 2)        the offset from b to a
var scaled = a * 2;         // (6, 8)        twice as far
var scaled2 = 2 * a;        // (6, 8)        same, either order
var half = a / 2;           // (1.5, 2)
float len = a.Length;       // 5             the distance / the speed
var dir = a.Normalized;     // (0.6, 0.8)    same direction, length 1
var none = Vector2.Zero;    // (0, 0)
```

Read `a - b` as "how to get from b to a". Snake points the tail at the body this way:
`snake.SnakeBits[^2].Position - snake.Tail.Position`.

## Moving at a speed

Position changes by **velocity x time**. With `dt` in seconds (see **The game loop**):

```csharp
sprite.Position += velocity * dt;
```

A velocity of `(200, 0)` moves 200 pixels to the right per second, whatever the frame rate.

## From an angle to a direction

Sprites rotate with `Rotation` (radians). To move "the way the sprite faces", turn the angle into a direction.
`Vector2.OnUnitCircle(angle)` returns the point at that angle on a circle of radius 1, which is a direction of length 1.

The catch: on that circle, angle 0 points **right**. Art is usually drawn pointing **up**. Asteroids subtracts
90 degrees to line them up:

```csharp
private static Vector2 Forward(float rotation)
{
    return Vector2.OnUnitCircle(rotation - float.DegreesToRadians(90));
}
```

| `Rotation` | `Forward(Rotation)` | Art points |
|---|---|---|
| 0 | `(0, -1)` | up |
| PI / 2 | `(1, 0)` | right |
| PI | `(0, 1)` | down |
| -PI / 2 | `(-1, 0)` | left |

`float.DegreesToRadians(90)` is .NET's own conversion (90 degrees = PI / 2). `MathF.Tau` is a full turn (2 x PI).

Uses in Asteroids:

```csharp
ship.Position + Forward(ship.Rotation) * ship.Size.Length / 2   // the ship's nose
bullet.Position += bulletSpeed * dt * Forward(bullet.Rotation)   // a bullet flying straight
```

## From a direction back to an angle

The other way round, Snake turns a movement direction into a rotation for its head sprite:

```csharp
private static float DirectionToRotation(Vector2 direction)
{
    return MathF.Atan2(direction.X, -direction.Y);    // for art that points up
}
```

`Atan2` gives the angle of a vector; the arguments are swapped and negated to match "0 = up".

## Speed and direction separately

`Length` is how fast, `Normalized` is which way. Splitting a velocity into the two lets you change one without the
other. Asteroids applies friction and a speed limit like this:

```csharp
float speed = shipVelocity.Length;
speed = MathF.Max(0F, speed - friction * dt);     // slow down, but not below 0
speed = MathF.Min(speed, maxShipSpeed);           // and never faster than the limit
shipVelocity = speed > 0F ? shipVelocity.Normalized * speed : Vector2.Zero;
```

A zero vector has no direction, so only normalize it when its length is above 0.

## Acceleration: why it feels like space

Changing the **velocity** instead of the position gives momentum:

```csharp
if (thrusting)
{
    shipVelocity += Forward(ship.Rotation) * (shipAcceleration * dt);
}
ship.Position += shipVelocity * dt;
```

| Approach | Feels like |
|---|---|
| `Position += direction * speed * dt` | Instant, precise: menus, top-down characters |
| `Velocity += direction * acceleration * dt`, then `Position += Velocity * dt` | Weighty, drifting: ships, cars, ice |
| Acceleration + friction | Drifts, then settles. Most "physical" games |

Tuning tips: high acceleration and high friction feels responsive; low friction feels slippery.

## Distance checks

The distance between two points is `(a - b).Length`. When you only compare distances, compare **squared**
distances and skip the square root:

```csharp
var d = a.Position - b.Position;
bool close = d.X * d.X + d.Y * d.Y <= range * range;
```

## A random point around something

Asteroids spawns rocks on a ring around the ship: a random angle and a random distance between a minimum and a maximum:

```csharp
float distance = min + rnd.NextSingle() * (max - min);
float angle = rnd.NextSingle() * MathF.Tau;
Vector2 point = center + distance * Forward(angle);
```

The minimum keeps the spawn fair (never on top of the player).

## Wrapping around the screen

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

To make objects disappear completely before reappearing, wrap at `-Size.X / 2` and `wnd.Size.X + Size.X / 2` instead of 0 and the window size.

## Common mistakes

| Mistake | Effect |
|---|---|
| Moving by `velocity` without `* dt` | Speed depends on the frame rate |
| Forgetting the 90 degree offset | Objects fly sideways |
| Normalizing a zero vector | Undefined result; guard with a length check |
| Using degrees where radians are expected | Tiny, wrong turns; convert with `float.DegreesToRadians` |
| "Up" as `(0, 1)` | Y grows downwards on screen; up is `(0, -1)` |
