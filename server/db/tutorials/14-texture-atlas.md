---
title: Texture atlases
summary: Cut a sprite sheet into equal tiles with TextureAtlas, get a ready sprite for any tile, and choose between an atlas and SetFrame.
difficulty: beginner
minutes: 15
author: denizkilicoglu
modules: TextureAtlas, RendererModule
---
A **texture atlas** is one image that holds many pictures of the same size in a grid: the frames of an animation,
the sizes of a rock, the tiles of a map. SoulMate's `TextureAtlas` cuts such an image into tiles for you.

The Asteroids demo keeps all six rock shapes in one image:

```text
asteroids_spritesheet.png  (492 x 75 pixels = 6 tiles of 82 x 75)
+------+------+------+------+------+------+
|  0   |  1   |  2   |  3   |  4   |  5   |
| big  | big  | med  | med  | small| small|
+------+------+------+------+------+------+
```

## Create an atlas

```csharp
using SoulMate.Graphics;
using SoulMate.Graphics.Resources.Global;

private TextureAtlas asteroidAtlas = null!;

public override void Start()
{
    var texture = Texture2D.FromFile(Path.Combine(AppContext.BaseDirectory, "resources", "asteroids_spritesheet.png"));
    asteroidAtlas = new(texture, new(82, 75));     // the size of ONE tile, in pixels
}
```

The tile size must divide the image evenly. The atlas keeps the texture; you can reach it as `asteroidAtlas.Texture`,
for example to set pixel-art filtering:

```csharp
asteroidAtlas.Texture.MagFilter = TextureMagFilter.Nearest;
asteroidAtlas.Texture.MinFilter = TextureMinFilter.Nearest;
```

## Get a sprite for a tile

The indexer takes a column and a row and returns a **new sprite** that already shows that tile:

```csharp
Sprite rock = asteroidAtlas[2, 0];       // column 2, row 0: a medium rock
rock.Position = new Vector2(300, 200);
RendererModule.Drawables.Add(rock);
```

Each call creates a separate sprite, so you can have many rocks from the same tile, each with its own position and
rotation. The sprite starts at the tile's size (82 x 75 here); change `Size` to scale it.

`asteroidAtlas.TileCount` tells you how many tiles there are. Asteroids uses it to recognize the smallest rock:

```csharp
if (asteroid.Frame == asteroidAtlas.TileCount - 1)   // the last tile
{
    // destroy instead of splitting
}
```

## Atlas or SetFrame?

You can show part of an image without an atlas, using `SetFrame` (see **Sprites, textures and sprite sheets**).
Both have a place:

| | `TextureAtlas` | `SetFrame` on one sprite |
|---|---|---|
| Typical use | Many objects, each showing a fixed tile (rocks, map tiles, items) | One object whose picture changes (button states, animation, snake colour) |
| Getting a tile | `atlas[x, y]` gives a new sprite | `sprite.SetFrame(x * w, y * h, w, h)` changes this sprite |
| Maths | None, the atlas knows the tile size | You calculate pixel rectangles |
| Demos | Asteroids (rocks) | Clicker (buttons), Snake (head colours), Asteroids (ship flame) |

Asteroids uses both: the rocks come from an atlas, while the ship is one sprite whose frame switches between
"engine off" and "engine on":

```csharp
ship.SetFrame(thrusting ? 16 : 0, 0, 16, 27);
```

## Making atlas images

- **Equal tiles, no gaps.** Every tile has the same width and height, packed edge to edge.
- **Centre each drawing in its tile.** Sprites are positioned by their centre, so a drawing that is off-centre in its tile
  looks off-centre in the game.
- **Transparent background** (PNG), so the empty parts of a tile don't show.
- **Keep the visible size in mind.** In Asteroids every tile is 82 x 75, even for the small rocks, so all rocks get the
  same sprite size and the same collision box. Either draw small rocks in smaller tiles in their own atlas, or store a
  radius per tile for collisions (see **Collision detection**).
- Free tools: Aseprite, LibreSprite, Piskel (in the browser) and GIMP all export sprite sheets.

## Troubleshooting

| Problem | Fix |
|---|---|
| The wrong picture, or half of two pictures | The tile size doesn't match the image. Width and height must divide evenly by the tile size. |
| Blurry tiles | Set `Nearest` filtering on `atlas.Texture`. |
| All sprites move together | You reused one sprite. Call `atlas[x, y]` once per object. |
| Small objects collide from far away | The sprite (and its box) is the full tile size. Use a per-tile radius. |
