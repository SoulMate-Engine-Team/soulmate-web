---
title: Make the art and sound for the Clicker
summary: The Clicker demo's repository ships without its images and sound. Generate a complete working set (buttons, hand, background and click sound) with one Python script, or draw your own to the exact sprite-sheet layouts.
difficulty: beginner
minutes: 20
author: berksonmezates
modules: RendererModule, AudioModule
---
The public [Clicker_game_demo](https://github.com/SoulMate-Engine-Team/Clicker_game_demo) repository contains the code,
but its `clicker/resources` folder is empty (only a `.gitkeep`). Without the images and the click sound, the game stops
at startup with a `FileNotFoundException`.

This tutorial gets you a working set in two ways:

1. **Generate it** with a short Python script (2 minutes)
2. **Draw your own** in any pixel or image editor, following the layouts below

## What the game expects

Everything goes in `clicker/resources/`. The names must match exactly, including the extension.

| File | Layout | Frames |
|---|---|---|
| `button_click.png` | **2 frames** side by side | normal, pressed |
| `button_upgrade.png` | **4 frames** side by side | normal, pressed, can't afford, maxed |
| `button_auto.png` | **4 frames** side by side | normal, pressed, can't afford, maxed |
| `pip.png` | **2 frames** side by side | off, on |
| `background.png` | one image | optional; the game runs without it |
| `hand.png` | **1 frame**, not a sheet | optional; the auto clicker's hand, drawn pointing left |
| `click.wav` | a short sound | played at random pitches, always slower and deeper than the file |

The code calculates the frame width as `image width / number of frames`, and the drawn size from the width, so **any
image size works** as long as the frames are equal and side by side:

```text
button_upgrade.png  (e.g. 800 x 80 = 4 frames of 200 x 80)
+-----------+-----------+-----------+-----------+
|  normal   |  pressed  | can't     |  maxed    |
|  (blue)   |  (darker) | afford    |  (gold)   |
|           |           |  (grey)   |           |
+-----------+-----------+-----------+-----------+
```

The upgrade button never reaches "maxed" (upgrades have no limit), but the frame must still exist, because both wide
buttons use the same 4-frame code.

The big button's hit test is a **circle** that fits the frame width, so draw it round and filling its frame.

The **hand** is a single picture. The game rests it to the right of the big button and moves it in to tap the button
every time the auto clicker fires, so draw it **pointing left**. If you would rather have it come from another side,
change `HandAngleDeg` in the code (see the section **The moving hand** in **Make your first game: a Clicker**).

The **click sound** is never played at its original speed. The game lowers the pitch (a speed change, so lower also
means *longer*) and adds a little randomness every time. Pitches end up between about 0.1x and 0.8x, so a 60 ms file
lasts between 75 ms and 600 ms in the game. Keep the file short, and prefer a fairly bright, high sound, because it
will be played lower.

## Option 1: generate everything

You need Python 3 and Pillow:

```bash
pip install pillow
```

Save this as `make_clicker_assets.py` in the repository's root folder (the one that contains `clicker`), and run it:

```bash
python make_clicker_assets.py
```

```python
# Generates every file the Clicker demo needs in clicker/resources.
# Needs Python 3 and Pillow:  pip install pillow
# Run from the folder that contains "clicker":  python make_clicker_assets.py
import math
import struct
import wave
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

OUT = Path("clicker/resources")
OUT.mkdir(parents=True, exist_ok=True)


def font(size):
    """Pillow 10.1+ can scale its built-in font; older versions fall back to the small one."""
    try:
        return ImageFont.load_default(size=size)
    except TypeError:
        return ImageFont.load_default()


def shade(color, factor):
    """Darker (factor < 1) or lighter (factor > 1) version of an RGB colour."""
    return tuple(max(0, min(255, int(c * factor))) for c in color)


def sheet(frames, frame_w, frame_h, draw_frame):
    """A horizontal sprite sheet: `frames` equal frames side by side, transparent background."""
    img = Image.new("RGBA", (frames * frame_w, frame_h), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    for i in range(frames):
        draw_frame(d, i, i * frame_w, frame_w, frame_h)
    return img


# Big round button: frame 0 normal, frame 1 pressed
GREEN = (72, 190, 110)

def big_button(d, i, x, w, h):
    pressed = i == 1
    face = shade(GREEN, 0.8 if pressed else 1.0)
    pad = 8
    drop = 0 if pressed else 10                      # the "3D" edge disappears when pressed
    top = pad + (10 if pressed else 0)
    d.ellipse([x + pad, top + 10, x + w - pad, h - pad], fill=shade(GREEN, 0.5))   # edge / shadow
    d.ellipse([x + pad, top, x + w - pad, h - pad - drop], fill=face, outline=shade(GREEN, 0.4), width=4)
    cx, cy = x + w // 2, (top + h - pad - drop) // 2
    d.text((cx, cy), "$", fill=(255, 255, 255), font=font(110), anchor="mm")

sheet(2, 256, 256, big_button).save(OUT / "button_click.png")


# Wide buttons: frame 0 normal, 1 pressed, 2 can't afford (grey), 3 maxed (gold)
def wide_button(color, symbol):
    def draw(d, i, x, w, h):
        base = [color, shade(color, 0.75), (120, 120, 128), (230, 185, 60)][i]
        top = 4 if i == 1 else 0
        d.rounded_rectangle([x + 4, 8, x + w - 4, h - 4], radius=14, fill=shade(base, 0.55))
        d.rounded_rectangle([x + 4, top, x + w - 4, h - 12 + top], radius=14, fill=base, outline=shade(base, 0.45), width=3)
        label = "MAX" if i == 3 else symbol
        d.text((x + w // 2, (h - 12) // 2 + top), label, fill=(255, 255, 255), font=font(24), anchor="mm")
    return draw

sheet(4, 200, 80, wide_button((70, 130, 230), "+1 / CLICK")).save(OUT / "button_upgrade.png")
sheet(4, 200, 80, wide_button((235, 120, 50), "AUTO")).save(OUT / "button_auto.png")


# Level pip: frame 0 off, frame 1 on
def pip(d, i, x, w, h):
    fill = (240, 200, 70) if i == 1 else (60, 60, 70)
    d.rectangle([x + 2, 2, x + w - 3, h - 3], fill=fill, outline=(20, 20, 25), width=2)

sheet(2, 20, 20, pip).save(OUT / "pip.png")


# Hand: one frame (not a sheet), drawn pointing LEFT, because the game puts it to the right of the button
def make_hand():
    S = 4                                   # draw 4x bigger, then shrink: smooth edges
    W, H = 160 * S, 110 * S
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    skin, line = (255, 205, 150), (120, 70, 40)
    sleeve = (70, 130, 230)
    lw = 3 * S

    def part(box, radius):
        d.rounded_rectangle([v * S for v in box], radius=radius * S, fill=skin, outline=line, width=lw)

    part((30, 32, 118, 88), 22)             # palm
    part((4, 36, 72, 54), 9)                # index finger, pointing left
    for i, y in enumerate((58, 70, 82)):    # three curled fingers
        part((26 - i * 2, y - 6, 62, y + 8), 7)
    part((48, 20, 92, 38), 9)               # thumb on top
    d.rounded_rectangle([v * S for v in (112, 28, 156, 92)], radius=8 * S, fill=sleeve,
                        outline=shade(sleeve, 0.5), width=lw)           # sleeve
    return img.resize((160, 110), Image.LANCZOS)

make_hand().save(OUT / "hand.png")


# Background: a simple vertical gradient (optional file)
bg = Image.new("RGB", (800, 600))
d = ImageDraw.Draw(bg)
for y in range(600):
    t = y / 599
    d.line([(0, y), (799, y)], fill=(int(28 + 20 * t), int(32 + 14 * t), int(48 + 30 * t)))
bg.save(OUT / "background.png")


# click.wav: a 60 ms click (a fast-decaying 1 kHz tone), 16-bit mono 44.1 kHz
rate = 44100
samples = int(rate * 0.06)
with wave.open(str(OUT / "click.wav"), "wb") as w:
    w.setnchannels(1)
    w.setsampwidth(2)
    w.setframerate(rate)
    frames = bytearray()
    for n in range(samples):
        t = n / rate
        value = math.sin(2 * math.pi * 1000 * t) * math.exp(-t * 80)
        frames += struct.pack("<h", int(value * 0.6 * 32767))
    w.writeframes(bytes(frames))

print("Wrote:", ", ".join(sorted(p.name for p in OUT.iterdir())))
```

It prints `Wrote: background.png, button_auto.png, button_click.png, button_upgrade.png, click.wav, hand.png, pip.png`.

What it makes:

- **Big button:** a green coin with a `$`, 256 x 256 per frame. The pressed frame is darker and lower, and its edge disappears, so it looks pushed in.
- **Upgrade (blue) and auto (orange) buttons:** 200 x 80 per frame, with the grey "can't afford" and gold "MAX" frames.
- **Pips:** 20 x 20 squares, dark when off, yellow when on.
- **Hand:** a cartoon pointing hand with a blue sleeve, 160 x 110, pointing left. It is drawn at 4x size and shrunk, so its edges are smooth.
- **Background:** an 800 x 600 dark gradient.
- **click.wav:** 60 ms of a 1 kHz tone that fades out fast, 16-bit mono at 44.1 kHz. In the game it is played slower, so you hear a lower, longer "thock".

Now run the game from the root folder:

```bash
dotnet run --project clicker
```

The `.csproj` copies `resources` next to the built game, so the files are found wherever you start it from.

## Option 2: draw your own

Any editor that exports PNG with transparency works: Aseprite, LibreSprite, Piskel (free, in the browser), GIMP or Krita.

1. Decide one frame size per sheet, for example 200 x 80 for the wide buttons.
2. Make a canvas that is **frames x frame width** wide: 800 x 80 for 4 frames.
3. Turn on a grid the size of one frame, so every drawing stays inside its cell.
4. Draw the frames left to right, in the order in the table above.
5. Keep the background **transparent**, and keep each drawing **centred** in its frame.
6. Export as PNG with the exact file name.

For the hand, draw one picture (no frames) of a hand or a pointing finger, facing left, with the fingertip at the
left edge. Leave a little transparent space around it, because the game positions it by its center.

Tips:

- **Make states obvious.** "Pressed" should look pushed (darker, shifted down). "Can't afford" should look disabled
  (grey). "Maxed" should look like a reward (gold).
- **Pixel art?** Draw small (for example 50 x 20 per frame) and let the game scale it up. The Clicker doesn't set
  `Nearest` filtering, so add that if you want hard pixel edges (see **Sprites, textures and sprite sheets**).
- **Sound:** any short `.wav` works. The game plays it at 0.1x to 0.8x speed, which stretches it, so keep the file
  under 60 ms or fast clicking (the last auto clicker level clicks 5 times per second) turns into mush. Free tools:
  jsfxr (in the browser) generates retro sound effects, and Audacity edits and exports `.wav`.

## Check your files

| Symptom | Cause |
|---|---|
| `FileNotFoundException ... button_click.png` | Wrong name or folder. Windows hides extensions, so check for `button_click.png.png`. |
| A button shows two pictures squashed together | The sheet has a different number of frames than the code expects. |
| Frames are cut off in the middle | The frames are not equal width, or there is spacing between them. |
| The big button reacts outside its circle | The drawing doesn't fill its frame. The hit circle's diameter is the frame width. |
| Grey boxes around the buttons | The PNG has no transparency. Export with an alpha channel. |
| No sound | `click.wav` is missing, or it isn't a plain PCM `.wav` file. |
| The click is a low, long rumble | Expected up to a point: the game plays it slower on purpose. Use a shorter or brighter file, or raise `PitchModifier` in the code. |
| The hand never appears | `hand.png` is missing or misnamed (the console shows a *hand.png not found* warning), or the auto clicker isn't bought yet. |
| The hand points away from the button | The game puts it to the right of the button, so it must point left. Flip the picture, or change `HandAngleDeg`. |

## Commit the art

If you made your own fork of the demo, commit `clicker/resources` so the next person can run it straight away. Check
the licence of anything you didn't make yourself.
