---
title: Collision detection
summary: Five ways the demos decide whether things touch: grid cells, point in box, point in circle, box against box and circle against circle, and how to pick the right one.
difficulty: intermediate
minutes: 25
author: volkanzeki
modules: MathLibrary, RendererModule
---
The engine draws sprites; deciding whether two things **touch** is up to your game. Each official demo solves it
differently, and together they cover the shapes you will need most.

| Test | Demo | Good for |
|---|---|---|
| Same grid cell | Snake | Games that move on a grid |
| Point in box | Snake (Quit button), Clicker (upgrade buttons) | Mouse over a rectangular button |
| Point in circle | Clicker (big round button) | Round buttons, "is the mouse near" |
| Box against box | Asteroids | Rectangular things that don't rotate |
| Circle against circle | Asteroids (improved hitboxes) | Rotating or round things: ships, rocks, balls |

Remember: a sprite's `Position` is its **centre**, and `Size` is its full width and height.

## Same grid cell

When everything moves cell by cell, collision is just comparing cells. Snake compares positions with a small tolerance
because they are floats:

```csharp
private static bool SamePlace(Vector2 a, Vector2 b)
{
    return MathF.Abs(a.X - b.X) < 1 && MathF.Abs(a.Y - b.Y) < 1;
}
```

Even simpler: store whole-number columns and rows in your own variables and convert to pixels only for drawing.

## Point in box

Is a point (usually the mouse) inside a sprite's rectangle? Compare the distance from the centre with half the size:

```csharp
private static bool PointInBox(float px, float py, Sprite s)
{
    return MathF.Abs(px - s.Position.X) <= s.Size.X / 2 &&
           MathF.Abs(py - s.Position.Y) <= s.Size.Y / 2;
}
```

## Point in circle

For round buttons the box would also react in the corners. The Clicker tests the distance to the centre against the
radius instead, comparing squares to avoid a square root:

```csharp
private static bool PointInCircle(float px, float py, Vector2 centre, float radius)
{
    float dx = px - centre.X;
    float dy = py - centre.Y;
    return dx * dx + dy * dy <= radius * radius;
}
```

## Box against box (AABB)

An **axis-aligned bounding box** is a rectangle that is never rotated. Two of them overlap unless one is completely to
the left, right, above or below the other. This is the Asteroids demo's test:

```csharp
private static bool BoxesOverlap(Sprite a, Sprite b)
{
    var ha = a.Size / 2;
    var hb = b.Size / 2;
    return !(a.Position.X - ha.X > b.Position.X + hb.X ||
             a.Position.X + ha.X < b.Position.X - hb.X ||
             a.Position.Y + ha.Y < b.Position.Y - hb.Y ||
             a.Position.Y - ha.Y > b.Position.Y + hb.Y);
}
```

It is fast and simple, but has two weaknesses:

1. **Rotation is ignored.** The box is built from `Size`, which doesn't change when the sprite rotates. A long, thin ship
   turned 45 degrees still uses its upright box.
2. **The box is the whole image.** Transparent space around the drawing counts too. In Asteroids every rock tile is
   82 x 75, so a small rock in the middle of its tile still has a full-size box.

## Circle against circle

Give each object a radius that matches its **visible** size. Two circles touch when the distance between the centres
is at most the sum of the radii:

```csharp
private static bool CirclesTouch(Vector2 a, float ra, Vector2 b, float rb)
{
    var d = a - b;
    float r = ra + rb;
    return d.X * d.X + d.Y * d.Y <= r * r;
}
```

A circle looks the same at every rotation, which makes it the best default for things that spin. Store the radius
next to the object, for example per atlas tile:

```csharp
private static readonly float[] asteroidRadius = [37, 37, 27, 27, 17, 17];   // measured from the tiles

CirclesTouch(ship.Position, 24, rock.Position, asteroidRadius[rockFrame]);
```

**Measuring a radius:** open the image, find the drawing's width and height inside its tile, take about half of the
average, and multiply by the sprite's draw scale. Slightly *smaller* than the drawing feels fair to players: a near miss
should be a miss.

## Choosing a shape

```text
Does the object move on a grid?            -> compare cells
Is it the mouse against a button?          -> point in box / point in circle
Does the object rotate, or is it round?    -> circles
Is it a wall, platform or crate?           -> boxes
```

Mixing is fine: in a platformer, the player and the platforms are boxes, and the coins are circles.

## Many objects

Testing every bullet against every rock is `bullets x rocks` tests per frame. With 10 bullets and 20 rocks that is
200 cheap tests, which is nothing. You only need cleverer structures (a grid of buckets, for example) with thousands
of objects.

What *does* matter is **what you do when something hits**. Removing a bullet or a rock while you are looping over its
list throws an exception. Collect the changes and apply them after the loop. **Spawn and remove objects while the game
runs** shows the pattern.

## Debugging hitboxes

When collisions feel wrong, draw the hitboxes. Make a 1-pixel white PNG, and for each object add a sprite from it with
the object's position and the hitbox's size, drawn last. You will see straight away whether the box is too big, too
small or in the wrong place. Remove them before you ship.

## Troubleshooting

| Problem | Cause |
|---|---|
| Hits from too far away | The box includes transparent space. Use a smaller box or a circle with a measured radius. |
| A rotated object collides oddly | Boxes don't rotate. Use a circle. |
| Fast bullets pass through thin objects | In one frame the bullet jumps past the object. Lower the speed, make the hitbox bigger, or test several points along the bullet's path. |
| Mouse hits are offset on a laptop | Convert the mouse to framebuffer pixels first (see **Keyboard and mouse input**). |
| `Collection was modified` exception | You removed an item from a list while looping over it. |
