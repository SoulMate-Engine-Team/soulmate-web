---
title: Draw text with a bitmap font
summary: The engine has no text renderer yet, so write your own drawable: a font sprite sheet, one reusable sprite, alignment and scaling.
difficulty: intermediate
minutes: 25
author: denizkilicoglu
modules: RendererModule
---
SoulMate doesn't have a text renderer yet. The Clicker works around it by writing numbers into the window title.
Snake goes further and draws real text on screen with a **bitmap font**: an image containing every character, and a
small class that draws a string one character at a time.

This tutorial explains that class, `BitmapText`, so you can use it in any game.

## Your own drawable: IDrawable

`RendererModule.Drawables` doesn't only accept sprites. Anything that implements `IDrawable` can be added:

```csharp
public interface IDrawable
{
    void Draw();
}
```

The renderer calls `Draw()` on every item in the list, every frame, in list order. Inside `Draw()` you can draw as
many sprites as you like by calling their `Draw()` method yourself. That is the whole trick.

## The font image

A font sheet is a grid of equally sized cells, one character per cell, in ASCII order. Snake's fonts:

- cells of **8 x 12** pixels
- **16 columns**, 6 rows (128 x 72 pixels)
- characters **32 to 127**: space first, then `! " # ...`, digits, `@ A B C ...`, and so on

```text
       col 0   1   2   3  ...  15
row 0:      !   "   #   ...   /      codes 32-47
row 1:  0   1   2   3   ...   ?      codes 48-63
row 2:  @   A   B   C   ...   O      codes 64-79
row 3:  P   Q   R   S   ...   _      codes 80-95
...
```

So character code `c` lives at:

```text
index  = c - 32
column = index % 16
row    = index / 16
pixel rectangle = (column * 8, row * 12, 8, 12)
```

The demo repository includes `make_assets.py`, which generates these sheets with Python and Pillow from any TrueType
font. Snake ships two: `font_light.png` (white with an outline, for the HUD) and `font_dark.png` (for light backgrounds).

## The class

```csharp
using SoulMate.Graphics;
using SoulMate.Graphics.Resources.Global;
using SoulMate.Mathematics;

enum TextAlign { Left, Center, Right }

sealed class BitmapText(Texture2D fontTexture, string text) : IDrawable
{
    public const int CellWidth = 8;
    public const int CellHeight = 12;
    private const int columnsInSheet = 16;
    private const int firstChar = 32;
    private const int lastChar = 127;

    public string Text = text;
    public Vector2 Position;            // the anchor point; what it means depends on Align
    public float Scale = 2;             // 2 = each font pixel becomes 2 x 2 screen pixels
    public TextAlign Align = TextAlign.Left;

    private readonly Sprite glyph = new(fontTexture);

    public void Draw()
    {
        float width = Text.Length * CellWidth * Scale;
        float left = Position.X;
        if (Align == TextAlign.Center) left -= width / 2;
        else if (Align == TextAlign.Right) left -= width;

        glyph.Size = new Vector2(CellWidth, CellHeight) * Scale;

        for (int i = 0; i < Text.Length; i++)
        {
            int index = Text[i];
            if (index < firstChar || index > lastChar) index = '?';
            index -= firstChar;

            int column = index % columnsInSheet;
            int row = index / columnsInSheet;
            glyph.SetFrame(column * CellWidth, row * CellHeight, CellWidth, CellHeight);
            glyph.Position = new Vector2(left + (i + 0.5F) * CellWidth * Scale, Position.Y);
            glyph.Draw();
        }
    }
}
```

## How it works

**One sprite for every character.** The class doesn't create a sprite per letter. It keeps a single `glyph` sprite
and, for each character, moves it, picks the character's frame with `SetFrame`, and draws it immediately. Changing
`Text` costs nothing: no sprites to create or delete.

**Alignment.** All characters have the same width (a *monospaced* font), so the total width is simply
`length x cell width x scale`. `Position.X` is the left edge, the middle or the right edge depending on `Align`, and
`left` is computed from it. Snake's HUD uses all three:

```csharp
levelText  = new BitmapText(fontLight, "") { Position = new Vector2(16, 17), Align = TextAlign.Left };
foodText   = new BitmapText(fontLight, "") { Position = new Vector2(wnd.Size.X / 2, 17), Align = TextAlign.Center };
pointsText = new BitmapText(fontLight, "") { Position = new Vector2(wnd.Size.X - 16, 17), Align = TextAlign.Right };
```

**Centers again.** Like every sprite, a glyph is positioned by its center, hence `(i + 0.5F)`: the first character's
center is half a cell from the left edge. `Position.Y` is the vertical center of the line.

**Unknown characters.** Anything outside 32 to 127 (accented or Turkish letters, emoji) is drawn as `?`.

## Using it

```csharp
var font = LoadTexture("font_light.png");       // with Nearest filtering, see below
var score = new BitmapText(font, "SCORE 0")
{
    Position = new Vector2(400, 30),
    Align = TextAlign.Center,
    Scale = 3
};
RendererModule.Drawables.Add(score);   // add it AFTER the game sprites so it is drawn on top

// later, in Update() or when the score changes:
score.Text = $"SCORE {points}";
```

Load the font with **nearest filtering** (see **Sprites, textures and sprite sheets**), otherwise scaled letters are blurry:

```csharp
texture.MagFilter = TextureMagFilter.Nearest;
texture.MinFilter = TextureMinFilter.Nearest;
```

Use whole-number scales (2, 3, 4) so every font pixel stays the same size. Snake uses 2 for the HUD and 4 for the big
result text.

## Replace the Clicker's window title

With this class, the Clicker's HUD can move from the window title onto the screen. Copy `BitmapText.cs`, a font sheet and Snake's `LoadTexture` helper into the Clicker; then only `UpdateTitle` needs to change:

```csharp
private BitmapText hud = null!;

// in Start(), after the buttons are added:
hud = new BitmapText(LoadTexture("font_light.png"), "")   // Snake's LoadTexture: Nearest filtering
{
    Position = new Vector2(fb.X / 2F, 30 * s),
    Align = TextAlign.Center,
    Scale = 2 * s
};
RendererModule.Drawables.Add(hud);

// instead of setting wnd.Title:
hud.Text = $"POINTS {points}   +{ClickPower}/CLICK";
```

## Ideas to extend it

1. **Multiple lines:** split `Text` on `'\n'` and move down by `CellHeight * Scale` for each line.
2. **Colours:** load several font sheets (as Snake does with light and dark) and choose one per text.
3. **Proportional fonts:** store a width per character and add up the widths instead of using one `CellWidth`.
4. **Wrapping:** given a maximum width, break lines at spaces.
5. **Turkish characters:** extend the sheet with extra rows for `ç ğ ı İ ö ş ü` and map those characters to the new cells.

## Troubleshooting

| Problem | Fix |
|---|---|
| Nothing appears | The text isn't in `RendererModule.Drawables`, or `Text` is empty. |
| Wrong characters | The sheet layout doesn't match the constants (cell size, 16 columns, first character 32). |
| Lowercase letters show as other symbols | The sheet has no lowercase glyphs. Use upper case, or add them to the sheet. |
| Blurry letters | Nearest filtering is not set, or the scale isn't a whole number. |
| Text is hidden behind the game | It was added to `Drawables` before the sprites it should cover. |
