---
title: The game loop: Start, Update, Terminate and delta time
summary: What the engine calls and when, how to measure frame time, and three timing patterns from the official demos: per-frame, every N seconds and fixed steps.
difficulty: beginner
minutes: 20
author: volkanzeki
modules: EngineCore, WindowManager
---
Every SoulMate game is a class that inherits from `GameLogic`. The engine owns the loop; you fill in three methods.

## The three methods

| Method | When it runs | Put here |
|---|---|---|
| `Start()` | Once, after the window and all modules are ready | Loading textures and sounds, creating sprites, initial state |
| `Update()` | Once **every frame** | Input, game rules, moving things, changing sprite frames |
| `Terminate()` | Once, when the window closes | Disposing sounds and audio engines, saving |

The engine's loop:

```text
Start()
repeat until the window is closed:
    handle window events (this updates the input state)
    Update()                    <-- your code
    draw every item in RendererModule.Drawables, in list order
Terminate()
```

You never call `Draw` yourself for things in `RendererModule.Drawables`; the engine draws them after each `Update()`.
To change what is drawn, change the sprites (position, frame, rotation) or the list.

To end the game from code, close the window: `WindowManager.GameWindow!.Close();`. The loop finishes and `Terminate()` runs.

## Frames are not equally long

`Update()` runs once per frame, but a frame can take 7 ms on one computer and 30 ms on another, or vary from frame to
frame. If you move something by a fixed amount per frame, the game runs at a different speed on every machine.

The fix is **delta time** (`dt`): the number of seconds the last frame took. Multiply speeds by it.

```csharp
using System.Diagnostics;

private readonly Stopwatch frameTimer = Stopwatch.StartNew();

public override void Update()
{
    var dt = (float)frameTimer.Elapsed.TotalSeconds;
    frameTimer.Restart();

    // 200 pixels per SECOND, whatever the frame rate
    player.Position = player.Position + new Vector2(200 * dt, 0);
}
```

> If you create the stopwatch with `new()` instead of `StartNew()`, call `frameTimer.Restart()` at the end of `Start()`.
> Otherwise the first `dt` includes all the loading time, and anything driven by it jumps on the first frame.

## Pattern 1: every frame

Things that should react immediately: hover effects, button frames, following the mouse. The Clicker sets every button's
frame each frame:

```csharp
clickButton.SetFrame(overClick && held ? 1 : 0);
```

No timer needed. Setting the same frame again every frame is cheap.

## Pattern 2: every N seconds

The Clicker's auto clicker fires every few seconds. Add `dt` to a timer and fire when it passes the interval:

```csharp
autoTimer += dt;
if (autoTimer >= AutoInterval)
{
    autoTimer %= AutoInterval;     // keep the leftover time
    Gain();
}
```

`%=` keeps the remainder: if the timer reached 5.03 s with a 5 s interval, the next countdown starts at 0.03 s, so over
many intervals the timing doesn't drift. It also means a long freeze (say 12 s) gives one click, not two in the same frame.

## Pattern 3: fixed steps

Snake's logic runs at a fixed rate (one cell every 0.16 s at level 1), while drawing still happens every frame:

```csharp
stepTimer += dt;
float stepTime = baseStepTime - snake.Frame * stepTimeDrop;
if (stepTimer < stepTime)
{
    return;            // not yet
}
stepTimer = 0;
Step();                // move one cell, check collisions, eat
```

Use fixed steps when the rules only make sense in whole units: grid movement, turn-based games, tick-based simulations.
Snake resets the timer to `0` instead of keeping the remainder, which is fine at these speeds.

If a game must never skip a step even after a long frame (a physics simulation, for example), run the step in a loop:

```csharp
stepTimer += dt;
while (stepTimer >= stepTime)
{
    stepTimer -= stepTime;
    Step();
}
```

## Pausing

Because all motion is driven by `dt`, pausing is simply not running that code. Snake's `Update()` only calls
`PlayFrame(dt)` in the `Playing` scene; in the `Paused` scene the snake freezes, and because `stepTimer` didn't grow,
it doesn't jump when you resume. See **Scenes and menus** for the full pattern.

## Common mistakes

| Mistake | Effect |
|---|---|
| Moving by a fixed number of pixels per frame | The game is faster on fast computers |
| Restarting the stopwatch somewhere else too | `dt` becomes 0 or tiny; things barely move |
| First `dt` includes loading time | A jump or double action on the first frame |
| Heavy work (loading files) in `Update()` | Stutter every frame; load in `Start()` and keep the result |
| `Thread.Sleep` in `Update()` | Freezes the whole game, including drawing and input |
