---
title: Keyboard and mouse input
summary: Held keys vs. keys pressed this frame, mouse buttons and position, hit tests for rectangular and round buttons, and the high-DPI mouse conversion.
difficulty: beginner
minutes: 20
author: alarakilicarslan
modules: InputModule, WindowManager
---
All input comes from `InputModule.Instance`, and is read inside `Update()`. The engine updates the input state right
before each `Update()` call.

```csharp
using Silk.NET.Input;     // Key and MouseButton
using SoulMate.Modules;   // InputModule

var input = InputModule.Instance;
```

## Held, or pressed this frame?

This is the most important distinction in input handling.

| Method | `true` when | Use it for |
|---|---|---|
| `IsKeyPressed(Key.W)` | **every frame** while the key is down | Continuous actions: moving, steering, charging |
| `WasPressedThisFrame(Key.Enter)` | **only the frame** the key went down | One-off actions: start, pause, jump, menu choices |
| `IsMouseButtonPressed(MouseButton.Left)` | every frame while the button is down | "Looks pressed" visuals, dragging |
| `WasMouseButtonPressedThisFrame(MouseButton.Left)` | only the frame the button went down | Clicks |
| `WasMouseButtonReleasedThisFrame(MouseButton.Left)` | only the frame the button went up | Click-on-release buttons |

If the Clicker gave points with `IsMouseButtonPressed`, holding the button would give a point every frame, hundreds per second.
If Snake paused with `IsKeyPressed(Key.P)`, holding P would toggle pause on and off every frame.

## Keyboard

Snake's controls, with WASD and arrow keys both working:

```csharp
bool up = input.IsKeyPressed(Key.W) || input.IsKeyPressed(Key.Up);
bool down = input.IsKeyPressed(Key.S) || input.IsKeyPressed(Key.Down);
bool left = input.IsKeyPressed(Key.A) || input.IsKeyPressed(Key.Left);
bool right = input.IsKeyPressed(Key.D) || input.IsKeyPressed(Key.Right);
```

And its menu keys, which must fire once:

```csharp
bool enter = input.WasPressedThisFrame(Key.Enter);
bool pause = input.WasPressedThisFrame(Key.P);
bool escape = input.WasPressedThisFrame(Key.Escape);
```

Read every key **once** at the top of `Update()` and store the results in variables, like above. The rest of your code
then works with plain booleans, which is easier to read and to change (for example, adding a second key for the same action).

### Remember intentions between steps

If your logic runs in steps (see **The game loop**), a key pressed between two steps must not be lost. Snake stores
the wanted direction in `nextDirection` every frame and only applies it on the next step. It also checks the
*current* direction so the player can't reverse into themselves:

```csharp
if (up && direction.Y == 0) nextDirection = new Vector2(0, -1);
```

## Mouse position

```csharp
var mouse = input.MousePosition;   // mouse.X, mouse.Y in WINDOW pixels, from the top-left
```

## Hit tests: is the mouse on this sprite?

Sprites are positioned by their **center**, so a rectangle test compares the distance from the center with half the size:

```csharp
private static bool MouseOver(Sprite sprite, float mx, float my)
{
    return MathF.Abs(mx - sprite.Position.X) <= sprite.Size.X / 2 &&
           MathF.Abs(my - sprite.Position.Y) <= sprite.Size.Y / 2;
}
```

For a round button (the Clicker's big button), test the distance from the center against the radius. Comparing squared
values avoids a square root:

```csharp
float dx = mx - sprite.Position.X;
float dy = my - sprite.Position.Y;
float r = sprite.Size.X * 0.5F;
bool inside = dx * dx + dy * dy <= r * r;
```

A complete button with three looks (normal, hovered/pressed, disabled):

```csharp
bool over = MouseOver(buyButton, mx, my);
bool held = input.IsMouseButtonPressed(MouseButton.Left);
bool clicked = input.WasMouseButtonPressedThisFrame(MouseButton.Left);

if (clicked && over && points >= price)
{
    Buy();
}

// frames: 0 normal, 1 pressed, 2 can't afford
SetSheetFrame(buyButton, 3, points < price ? 2 : (over && held ? 1 : 0));
```

When buttons can overlap, check them with `if ... else if ...` so one click triggers only one button, like the Clicker does.

## High-DPI: convert the mouse to framebuffer pixels

The mouse position is in **window** pixels, but sprites are drawn in **framebuffer** pixels. On normal screens they
are the same. With display scaling (150% on many laptops) the framebuffer is bigger, and clicks land in the wrong place
unless you convert:

```csharp
var wnd = WindowManager.GameWindow!;
var mouse = input.MousePosition;
float mx = mouse.X * wnd.FramebufferSize.X / wnd.Size.X;
float my = mouse.Y * wnd.FramebufferSize.Y / wnd.Size.Y;
```

Use `mx`, `my` for every hit test. The Clicker does this; Snake does not, which is one of its challenges.

## Troubleshooting

| Problem | Fix |
|---|---|
| An action happens many times per press | Use `WasPressedThisFrame` / `WasMouseButtonPressedThisFrame`. |
| Movement stutters or needs repeated taps | Use `IsKeyPressed` for continuous movement. |
| Key presses are sometimes ignored | You read input outside `Update()`, or only on frames where a step runs. Read every frame, act on the step. |
| Clicks are offset on a laptop | Convert the mouse position to framebuffer pixels. |
| Clicking near the corner of a round button works | Use the circle test instead of the rectangle test. |
| One click triggers two buttons | Use `else if` between the button checks. |
