---
title: Sprites, textures and sprite sheets
summary: Load images, place and size sprites, pick frames from sprite sheets, rotate, control draw order, keep pixel art sharp and fill the window with a background.
difficulty: beginner
minutes: 25
author: denizkilicoglu
modules: RendererModule, WindowManager
---
Everything you see in a SoulMate game is a `Sprite` (or your own `IDrawable`) in `RendererModule.Drawables`.
This guide collects everything about sprites that the Clicker and Snake demos use.

Usings for the examples:

```csharp
using Silk.NET.OpenGL;
using SoulMate.Graphics;
using SoulMate.Graphics.Resources.Global;
using SoulMate.Mathematics;
using SoulMate.Modules;
```

## Texture vs. sprite

- A **`Texture2D`** is an image loaded into the graphics card. Load it once.
- A **`Sprite`** is one *use* of a texture on screen: where, how big, which part, how rotated.

Many sprites can share one texture. Snake loads `body.png` once and creates a new body sprite from it every time the snake grows.

```csharp
var texture = Texture2D.FromFile(Path.Combine(AppContext.BaseDirectory, "resources", "player.png"));

var player = new Sprite(texture)
{
    Position = new Vector2(400, 300),    // the CENTER of the sprite, in pixels from the top-left
    Size = new Vector2(64, 64)           // drawn size in pixels
};
player.SetFrame(0, 0, texture.Width, texture.Height);   // show the whole image

RendererModule.Drawables.Add(player);    // nothing is drawn until it is in this list
```

`texture.Width` and `texture.Height` are the image's real pixel size.

## Turn on transparency once

PNGs with transparent pixels need blending enabled, once, in `Start()`:

```csharp
GraphicsEnvironment.GetAPI().EnableCapability(EnableCap.Blend);
GraphicsEnvironment.GetAPI().BlendFunc();
```

Without it, transparent areas show up black or white.

## Coordinates

- `(0, 0)` is the **top-left** of the window. X grows to the right, **Y grows downwards**.
- `Position` is the **center** of the sprite, not its corner. The middle of an 800 x 600 window is `(400, 300)`.
- `Size` is the drawn size. The image is stretched to fit it.

To keep an image's proportions, compute the height from the width:

```csharp
float height = width * texture.Height / texture.Width;
```

## Sprite sheets and SetFrame

A **sprite sheet** is one image with several frames side by side. `SetFrame(x, y, width, height)` chooses which
rectangle of the texture (in texture pixels) the sprite shows.

```text
button.png (2 frames of 80 x 24)
+----------+----------+
| normal   | hovered  |
| x = 0    | x = 80   |
+----------+----------+
```

```csharp
quitButton.SetFrame(hovering ? 80 : 0, 0, 80, 24);
```

A helper for any horizontal sheet with equally wide frames, from the Clicker:

```csharp
private static void SetSheetFrame(Sprite sprite, int frames, int index)
{
    int w = sprite.Texture.Width / frames;
    sprite.SetFrame(index * w, 0, w, sprite.Texture.Height);
}
```

Because the frame width is calculated from the image, you can swap in bigger or smaller art and nothing breaks.

Uses of frames in the demos:

| Demo | Sheet | Frames mean |
|---|---|---|
| Clicker | `button_upgrade.png` | normal, pressed, can't afford, maxed |
| Clicker | `pip.png` | off, on |
| Snake | `head.png`, `body.png`, `tail.png` | one colour per level |
| Snake | `font_light.png` | one character per cell (a 2D grid of frames) |

**Changing a frame is much cheaper than loading another image**, and all frames are already in memory.
If you forget `SetFrame` on a sheet, the sprite shows *all* frames squashed into one.

## Rotation

`Rotation` is in **radians**: `MathF.PI` is 180 degrees, `MathF.PI / 2` is 90 degrees.

```csharp
head.Rotation = MathF.PI / 2;     // art faces up, now faces right
```

To face a direction vector (art facing up), Snake uses:

```csharp
private static float DirectionToRotation(Vector2 direction)
{
    return MathF.Atan2(direction.X, -direction.Y);
}
```

## Draw order

`RendererModule.Drawables` is drawn **in list order**: the first item is at the back, the last on top.

```csharp
RendererModule.Drawables.Add(background);   // back
RendererModule.Drawables.Add(player);
RendererModule.Drawables.Add(hudText);      // front
```

You can change the list at any time: `Add`, `Remove(sprite)` and `Clear()`. Snake builds a whole screen with
`Clear()` followed by `Add` calls, and shows the pause screen by adding it last. A sprite that is removed from the
list is not drawn but still exists, so you can add it back later.

## Pixel art: keep it sharp

When a texture is drawn bigger than it is, the GPU smooths it by default. Great for photos, blurry for pixel art.
Snake draws its 20 px art at 40 px and keeps it crisp with nearest-pixel filtering:

```csharp
private static Texture2D LoadTexture(string name)
{
    var texture = Texture2D.FromFile(Path.Combine(AppContext.BaseDirectory, "resources", name));
    texture.MagFilter = TextureMagFilter.Nearest;   // when drawn bigger
    texture.MinFilter = TextureMinFilter.Nearest;   // when drawn smaller
    return texture;
}
```

For pixel art, draw at **whole multiples** of the original size (2x, 3x, 4x); 1.5x makes some pixels wider than others.

## A background that fills the window

From the Clicker: "cover" scaling fills the whole window while keeping the image's aspect ratio. Anything that
sticks out is simply outside the window.

```csharp
var fb = WindowManager.GameWindow!.FramebufferSize;
float cover = MathF.Max(fb.X / (float)bgTex.Width, fb.Y / (float)bgTex.Height);

var background = new Sprite(bgTex)
{
    Position = new Vector2(fb.X / 2F, fb.Y / 2F),
    Size = new Vector2(bgTex.Width * cover, bgTex.Height * cover)
};
background.SetFrame(0, 0, bgTex.Width, bgTex.Height);
RendererModule.Drawables.Add(background);      // add it FIRST so it is behind everything
```

Use `MathF.Min` instead of `Max` for "contain" scaling: the whole image is visible, with empty bars on two sides.

## High-DPI screens

Sprites are positioned in **framebuffer** pixels. On a normal screen the framebuffer is the same size as the window,
but on a laptop with 150% display scaling an 800 x 600 window has a 1200 x 900 framebuffer. Design for one size and scale:

```csharp
const float DesignWidth = 800F;
var fb = WindowManager.GameWindow!.FramebufferSize;
float s = fb.X / DesignWidth;          // 1 on normal screens, 1.5 at 150% scaling

button.Position = new Vector2(fb.X / 2F, fb.Y - 100 * s);
button.Size = new Vector2(200 * s, 80 * s);
```

The mouse is in *window* pixels, so it needs the opposite conversion: see **Keyboard and mouse input**.

## Troubleshooting

| Problem | Fix |
|---|---|
| Nothing appears | The sprite isn't in `RendererModule.Drawables`, or `Position` is outside the window, or `Size` is zero. |
| Several frames squashed together | Call `SetFrame` for that sprite. |
| Transparent parts are black or white | Enable blending in `Start()`. |
| Pixel art is blurry | Set `MagFilter`/`MinFilter` to `Nearest`. |
| The background covers everything | It was added after the other sprites. Add it first. |
| The layout looks small on a laptop | High-DPI: scale with `FramebufferSize`. |
