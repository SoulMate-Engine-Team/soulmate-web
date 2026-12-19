---
title: Make your first game: a Clicker
summary: Build a complete clicker game step by step, with sprite-sheet buttons, mouse input, sound, upgrades, an auto clicker with an animated hand, and particles.
difficulty: beginner
minutes: 120
author: berksonmezates
modules: EngineCore, ModuleManager, WindowManager, RendererModule, InputModule, AudioModule
---
In this tutorial you will build a complete small game with the SoulMate engine, one step at a time.
After every step the game builds and runs, so you can always see what your last change did.

**What you will build**

- A big button in the middle of the window. Click it to earn points (with a click sound).
- An **upgrade** button: spend points to earn more points per click.
- An **auto clicker** button: buys a robot that clicks for you. 5 levels, each one faster.
- A background image.
- A **moving hand** that clicks the button for you once you own the auto clicker.
- A burst of **particles** every time you earn points.
- Click sounds with a deep, slightly **random pitch**, so they never sound exactly the same.

**What you will learn**

- How the engine is split into **modules** and how to pick the ones your game needs
- The game lifecycle: `Start`, `Update`, `Terminate`
- Drawing **sprites** and using **sprite sheets** (several frames in one image)
- Reading **mouse input**
- Playing **sound effects**
- Timers and delta time
- Simple animation (moving a sprite over time) and particles
- Randomness

> **Heads up:** the engine has no text renderer yet. Whenever the game needs to show numbers
> (points, prices), we put them in the **window title**. When a text module exists, only the
> `UpdateTitle` method needs to change.


## How the engine works

### Modules

The engine is built from independent **modules**. Each module does one job and does not need the others.

| Module | Job |
|---|---|
| `RendererModule` | Draws everything on screen |
| `AudioModule` | Creates audio engines and plays sounds |
| `InputModule` | Keyboard and mouse state |

A module is any class that implements `IEngineModule`:

```csharp
public interface IEngineModule
{
    void Initialize();
    void Terminate();
}
```

**You decide which modules your game uses**, by registering them before the engine starts:

```csharp
ModuleManager.UseDefaults();   // shortcut: Renderer + Audio + Input
```

or, if you only want some of them:

```csharp
ModuleManager.AddModule(RendererModule.Instance);
ModuleManager.AddModule(InputModule.Instance);
// no AudioModule: a silent game
```

Rules to remember:

- Register modules **before** `EngineCore.Run(...)`. Changing modules after the engine started throws an `InvalidOperationException`.
- Modules are initialized in the order you added them, and terminated in the same order.
- If you leave a module out, don't use it in your game code (a game without `AudioModule` must not call `AudioModule.Instance`).
- You can write your own module by implementing `IEngineModule` and adding it with `ModuleManager.AddModule(...)`. Look at `ExampleModule.cs` in the engine for the smallest possible example.

This is how the engine stays small: the clicker game uses all three default modules, but a different game may use only two, or add its own.

### The game lifecycle

Your game is a class that inherits from `GameLogic` and has three methods:

| Method | When it runs |
|---|---|
| `Start()` | Once, after the engine and all modules are ready. Load things here. |
| `Update()` | Once **every frame**. Game rules go here. |
| `Terminate()` | Once, when the window closes. Clean up here. |

The engine's main loop looks like this:

```text
Start()
repeat until the window is closed:
    handle window events (this updates the input state)
    Update()                   <-- your code
    draw every sprite in RendererModule.Drawables, in list order
Terminate()
```

Two consequences that matter for this tutorial:

1. **Input is read inside `Update()`.** `InputModule` has methods like "was the mouse pressed *this frame*".
2. **Draw order = list order.** Whatever you add to `RendererModule.Drawables` first is drawn first, so later items appear on top. This is how a background stays behind everything else.

### Sprites

A `Sprite` is a picture on screen. It has:

- `Position`: where the **center** of the picture is, in pixels from the top-left corner of the window
- `Size`: how big it is drawn, in pixels
- `SetFrame(x, y, w, h)`: which rectangle of the image to show

A sprite only shows up after you add it to `RendererModule.Drawables`.


## Set up the project

You need:

- The **.NET SDK** version the engine targets (`net11.0`). Check with `dotnet --version`.
- **Git**, and access to the engine repository.
- Any editor (Visual Studio, VS Code, Rider).

### Create the folders

```bash
mkdir clicker-game
cd clicker-game
git init
```

### Add the engine as a submodule

```bash
git submodule add -b development https://github.com/SoulMate-Engine-Team/soulmate-engine-main.git soulmate-engine-main
```

A submodule keeps the engine as its own repository inside your game repository.
Anyone who clones your game later gets the engine with:

```bash
git clone --recurse-submodules <your-game-repo-url>
```

(If they forgot the flag: `git submodule update --init`.)

### Create the game project

```bash
dotnet new console -o clicker
dotnet new gitignore
mkdir clicker/resources
```

Replace the contents of `clicker/Clicker.csproj` with:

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
  </ItemGroup>
  <ItemGroup>
    <!-- copy images and sounds next to the .exe so the game doesn't depend on the working directory -->
    <None Update="resources\**" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

The two important lines:

- `ProjectReference` makes your game use the engine.
- `None Update="resources\**" ...` copies everything in `resources` next to the built game. Your code loads files from there.

### Prepare the assets

Put these files in `clicker/resources/`. **The names must match exactly** (including the `.png` / `.wav` extension).

| File | What it is | Layout |
|---|---|---|
| `click.wav` | A short click sound | any short `.wav` |
| `button_click.png` | The big button | **2 frames** side by side: normal, pressed |
| `button_upgrade.png` | The upgrade button | **4 frames** side by side: normal, pressed, can't afford, maxed |
| `button_auto.png` | The auto clicker button | **4 frames** side by side: normal, pressed, can't afford, maxed |
| `pip.png` | A small square for level indicators | **2 frames** side by side: off, on |
| `background.png` | Background (optional) | any size |
| `hand.png` | The auto clicker's hand (optional) | **1 frame**. It rests to the right of the big button, so draw it **pointing left** |

> **No art yet?** The tutorial **Make the art and sound for the Clicker** generates a complete working set with one script.

**What is a sprite sheet?** One image that contains several frames next to each other, all the same width:

```text
button_click.png (2 frames)
+----------------+----------------+
|    frame 0     |    frame 1     |
|    normal      |    pressed     |
+----------------+----------------+
```

Instead of loading a different image for every button state, we load one image and
choose which part to show with `SetFrame`. Use PNGs with a transparent background.
The images can be any size; the code adapts.


## An empty window

Replace `clicker/Program.cs`:

```csharp
using SoulMate;
using SoulMate.Modules;
using ClickerGame;
using Silk.NET.Windowing;

ModuleManager.UseDefaults();
EngineCore.Run(new Clicker(), WindowOptions.Default with
{
    Size = new(800, 600),
    Title = "Clicker",
    WindowBorder = WindowBorder.Fixed
});
```

This does three things: registers the default modules, creates the game object, and starts the engine
with an 800x600 window that cannot be resized.

Create `clicker/Clicker.cs`:

```csharp
using Silk.NET.Windowing;
using SoulMate;

namespace ClickerGame;

public sealed class Clicker : GameLogic
{
    public override void Start()
    {
        WindowManager.GameWindow!.Center();   // put the window in the middle of the screen
    }

    public override void Update()
    {
    }

    public override void Terminate()
    {
    }
}
```

> `Center()` comes from the `Silk.NET.Windowing` namespace. Without the `using Silk.NET.Windowing;` line
> you get the error *"IWindow does not contain a definition for Center"*.

Run it from the folder that contains your `.sln` / the `clicker` folder:

```bash
dotnet run --project clicker
```

You should see an empty, centered 800x600 window.


## Draw a sprite

Now we draw the big button. Add the `using` lines at the top of `Clicker.cs`:

```csharp
using Silk.NET.OpenGL;
using SoulMate.Graphics;
using SoulMate.Graphics.Resources.Global;
using SoulMate.Mathematics;
using SoulMate.Modules;
```

Replace `Start()`:

```csharp
public override void Start()
{
    var wnd = WindowManager.GameWindow!;
    wnd.Center();

    // Turn on transparency so the PNG's transparent pixels are really transparent.
    GraphicsEnvironment.GetAPI().EnableCapability(EnableCap.Blend);
    GraphicsEnvironment.GetAPI().BlendFunc();

    var basePath = Path.Combine(AppContext.BaseDirectory, "resources");
    var texture = Texture2D.FromFile(Path.Combine(basePath, "button_click.png"));

    var fb = wnd.FramebufferSize;
    var sprite = new Sprite(texture)
    {
        Position = new Vector2(fb.X / 2F, fb.Y / 2F),   // center of the window
        Size = new Vector2(220, 220)                     // drawn at 220x220 pixels
    };

    // The image has 2 frames side by side. Show only the first one (the left half).
    sprite.SetFrame(0, 0, texture.Width / 2, texture.Height);

    RendererModule.Drawables.Add(sprite);                // nothing is drawn until it is in this list
}
```

Run it. The big button is in the middle of the window.

Things to understand here:

- `AppContext.BaseDirectory` is the folder of the built game. Because of the `.csproj` rule from the setup step, `resources` is copied there.
- Without `SetFrame`, the sprite would squash **both** frames into one picture.
- A sprite is positioned from its **center**, so `(fb.X / 2, fb.Y / 2)` is the exact middle.
- `FramebufferSize` is the real pixel size we draw in. On normal screens it equals the window size (800x600). On high-DPI screens it is bigger. We handle that in the next step.


## A reusable Button

We will have three buttons, so let's write the sprite-sheet logic once.

Add these helpers **inside the `Clicker` class**:

```csharp
// Size with the given width that keeps the aspect ratio of ONE frame of the sheet.
private static Vector2 FitWidth(Texture2D tex, int frames, float width)
{
    float frameW = tex.Width / frames;
    return new Vector2(width, width * tex.Height / frameW);
}

// Show frame number `index` of a horizontal sprite sheet with `frames` equal frames.
private static void SetSheetFrame(Sprite sprite, int frames, int index)
{
    int w = sprite.Texture.Width / frames;
    sprite.SetFrame(index * w, 0, w, sprite.Texture.Height);
}
```

Because the frame size is calculated from the image, **you can swap the art for any size** and nothing breaks.

Now a small nested class for a button. Put it at the bottom of the `Clicker` class:

```csharp
/// <summary>A sprite with a multi-frame sheet and a hit test.</summary>
private sealed class Button
{
    public readonly Sprite Sprite;
    private readonly int frames;
    private readonly bool round;

    public Button(Texture2D texture, int frames, Vector2 position, float width, bool round = false)
    {
        this.frames = frames;
        this.round = round;
        Sprite = new Sprite(texture)
        {
            Position = position,
            Size = FitWidth(texture, frames, width)
        };
        SetFrame(0);
    }

    public void SetFrame(int index) => SetSheetFrame(Sprite, frames, index);

    // Is the point (x, y) on the button? Sprite.Position is the CENTER of the sprite.
    public bool Contains(float x, float y)
    {
        float dx = x - Sprite.Position.X;
        float dy = y - Sprite.Position.Y;

        if (round)
        {
            float r = Sprite.Size.X * 0.5F;      // a circle that fits the frame
            return dx * dx + dy * dy <= r * r;
        }

        return MathF.Abs(dx) <= Sprite.Size.X / 2F && MathF.Abs(dy) <= Sprite.Size.Y / 2F;
    }
}
```

`Contains` is how we will know if the mouse is on a button. The big button is round, so we test the distance
from its center instead of a rectangle.

Now use it. Add constants and a field at the top of the class:

```csharp
private const float DesignWidth = 800F;   // the window size we designed the layout for
private const float BigWidth = 220F;

private Button clickButton = null!;
```

And replace `Start()` with:

```csharp
public override void Start()
{
    var wnd = WindowManager.GameWindow!;
    wnd.Center();

    GraphicsEnvironment.GetAPI().EnableCapability(EnableCap.Blend);
    GraphicsEnvironment.GetAPI().BlendFunc();

    var basePath = Path.Combine(AppContext.BaseDirectory, "resources");

    // Sprites are positioned in framebuffer pixels. On high-DPI screens the framebuffer is
    // bigger than 800 wide, so we scale everything to keep the same look.
    var fb = wnd.FramebufferSize;
    float s = fb.X / DesignWidth;

    var clickTex = Texture2D.FromFile(Path.Combine(basePath, "button_click.png"));
    clickButton = new Button(clickTex, 2, new Vector2(fb.X / 2F, fb.Y / 2F), BigWidth * s, round: true);

    RendererModule.Drawables.Add(clickButton.Sprite);
}
```

Run: it looks the same as before, but now it is ready to be clicked.


## Mouse input and points

Add `using Silk.NET.Input;` at the top (it contains `MouseButton`), and these fields:

```csharp
private long points;
private string lastTitle = "";
```

Replace `Update()`:

```csharp
public override void Update()
{
    var input = InputModule.Instance;
    var wnd = WindowManager.GameWindow!;

    // The mouse position is in WINDOW pixels, sprites are in FRAMEBUFFER pixels.
    // They are the same on normal screens and different on high-DPI screens, so convert.
    var mouse = input.MousePosition;
    float mx = mouse.X * wnd.FramebufferSize.X / wnd.Size.X;
    float my = mouse.Y * wnd.FramebufferSize.Y / wnd.Size.Y;

    bool held = input.IsMouseButtonPressed(MouseButton.Left);                 // is it down right now?
    bool pressedNow = input.WasMouseButtonPressedThisFrame(MouseButton.Left); // did it go down THIS frame?

    bool overClick = clickButton.Contains(mx, my);

    if (pressedNow && overClick)
    {
        points++;
    }

    // Frame 1 (pressed) while the mouse is held on the button, otherwise frame 0.
    clickButton.SetFrame(overClick && held ? 1 : 0);

    UpdateTitle(wnd);
}

// No text renderer yet, so the "HUD" lives in the window title.
private void UpdateTitle(IWindow wnd)
{
    string title = $"Points: {points}";

    if (title != lastTitle)          // only touch the window when the text changed
    {
        wnd.Title = title;
        lastTitle = title;
    }
}
```

Run and click the button. The points in the title go up and the button looks pressed while you hold it.

**Held vs. pressed this frame** is important:

- `IsMouseButtonPressed` is `true` for *every* frame while you hold the button. Good for "looks pressed".
- `WasMouseButtonPressedThisFrame` is `true` for **one** frame, when you press. Good for "do something once per click". If we gave points with `IsMouseButtonPressed`, holding the button would give hundreds of points per second.


## Click sound

Add `using SoulMate.Logging;` and `using SoulMate.Modules.Audio;` at the top. Add fields:

```csharp
private AudioEngine engine = null!;
private AudioBuffer clickBuffer = null!;
```

In `Start()`, right after `var basePath = ...`, add:

```csharp
using (var log = new ScopedLog("init audio engine"))
{
    engine = AudioModule.Instance.CreateEngine();
    engine.Volume = 0.3F;                 // 0 = silent, 1 = full volume
}

using (var log = new ScopedLog("load sfx"))
{
    // Load the file once into memory, then play it as many times as you want.
    clickBuffer = engine.LoadFileToBuffer(Path.Combine(basePath, "click.wav"));
}
```

> `ScopedLog` just prints "load sfx" / "load sfx done" in the console. It is optional but nice for finding what is slow or what crashed during loading.

Add a method to the class:

```csharp
private void PlayClick(float pitch)
{
    engine.PlayOneShot(clickBuffer, new AudioOneShotSettings { Pitch = pitch });
}
```

At the **top of `Update()`**, add:

```csharp
engine.DrainOneShotQueue();     // lets the audio engine start sounds that were queued
```

In `Update()`, play the sound when the button is clicked:

```csharp
if (pressedNow && overClick)
{
    points++;
    PlayClick(1F);
}
```

And free the audio resources in `Terminate()`:

```csharp
public override void Terminate()
{
    clickBuffer.Dispose();
    engine.Dispose();
}
```

Run, click, listen. 🔊

`Pitch` changes how high the sound is (`1` = original). We will reuse one sound for different events by changing the pitch.


## The upgrade button

Now the game gets a goal. Add the tuning constants at the top of the class:

```csharp
private const long BaseUpgradeCost = 10;
private const double UpgradeCostGrowth = 1.5;
private const int PointsPerUpgrade = 1;
private const float WideWidth = 200F;
```

Fields and computed properties:

```csharp
private Button upgradeButton = null!;
private int upgradeLevel;

private long ClickPower => 1 + upgradeLevel * (upgradeLevel + 1) / 2 * PointsPerUpgrade;
private long UpgradeCost => (long)Math.Round(BaseUpgradeCost * Math.Pow(UpgradeCostGrowth, upgradeLevel));
```

Those two properties are the game's rules in one place. Power starts at 1, and every level adds *one more than the previous level*: +1, then +2, then +3... so the power goes 1, 2, 4, 7, 11, ...
The cost starts at 10 and is multiplied by 1.5 each level (10, 15, 22, 34, 51...).
To balance your game, you only change numbers at the top.

In `Start()` (after creating `clickButton`):

```csharp
var upgradeTex = Texture2D.FromFile(Path.Combine(basePath, "button_upgrade.png"));
upgradeButton = new Button(upgradeTex, 4, new Vector2(fb.X / 2F - 160 * s, fb.Y - 100 * s), WideWidth * s);
RendererModule.Drawables.Add(upgradeButton.Sprite);
```

Add a helper that gives points:

```csharp
private void Gain() => points += ClickPower;
```

Now update the clicking code in `Update()`. Replace the `if (pressedNow && overClick)` block with:

```csharp
bool overUpgrade = upgradeButton.Contains(mx, my);

if (pressedNow)
{
    if (overClick)
    {
        Gain();
        PlayClick(1F);
    }
    else if (overUpgrade && points >= UpgradeCost)     // can we afford it?
    {
        points -= UpgradeCost;
        upgradeLevel++;
        PlayClick(1.5F);                                // higher pitch = "bought something"
    }
}
```

Set the button frame right after it. Frame 2 is the greyed-out "can't afford" picture:

```csharp
upgradeButton.SetFrame(points < UpgradeCost ? 2 : (overUpgrade && held ? 1 : 0));
```

And show the new numbers in the title:

```csharp
string title = $"Points: {points} | +{ClickPower}/click | Upgrade: {UpgradeCost} pts";
```

Run, collect 10 clicks, buy an upgrade, and watch `+2/click` appear.


## The auto clicker

The auto clicker has these rules:

| Purchase | Cost | Clicks every |
|---|---|---|
| 1 | 100 | 3 s |
| 2 | 200 | 2 s |
| 3 | 400 | 1 s |
| 4 | 800 | 0.5 s |
| 5 | 1600 | 0.2 s (max) |

Each purchase **doubles** the cost and makes the robot faster. The intervals live in a list, so you can choose any numbers you like.

### Delta time

`Update()` runs once per frame, and frames don't take the same time on every computer. To make
"every 3 seconds" mean 3 real seconds, we measure how long the last frame took (**delta time**, `dt`) with a stopwatch.

Add `using System.Diagnostics;` at the top.

Constants:

```csharp
private const long AutoBaseCost = 100;
private const int AutoMaxLevel = 5;
private static readonly float[] AutoIntervals = [3F, 2F, 1F, 0.5F, 0.2F];   // seconds, one per level
```

Fields and properties:

```csharp
private Button autoButton = null!;
private readonly Stopwatch frameTimer = new();
private int autoLevel;                 // 0 = not bought yet
private float autoTimer;               // seconds since the last auto click
private float autoFlash;               // keeps the big button "pressed" for a moment when auto fires

private bool AutoMaxed => autoLevel >= AutoMaxLevel;
private long AutoCost => AutoBaseCost << autoLevel;     // 100, 200, 400, 800, 1600
private float AutoInterval => AutoIntervals[Math.Clamp(autoLevel - 1, 0, AutoIntervals.Length - 1)];
```

`AutoBaseCost << autoLevel` is "multiply by 2, `autoLevel` times", a quick way to double the price each purchase.
`AutoInterval` looks up the time for the current level in the list (level 1 is index 0). It is only meaningful when `autoLevel > 0`.

In `Start()`:

```csharp
var autoTex = Texture2D.FromFile(Path.Combine(basePath, "button_auto.png"));
autoButton = new Button(autoTex, 4, new Vector2(fb.X / 2F + 160 * s, fb.Y - 100 * s), WideWidth * s);
RendererModule.Drawables.Add(autoButton.Sprite);

frameTimer.Restart();        // put this at the END of Start()
```

At the top of `Update()` (after `DrainOneShotQueue`) measure the frame time:

```csharp
var dt = (float)frameTimer.Elapsed.TotalSeconds;
frameTimer.Restart();
```

In the click handling, add the purchase:

```csharp
bool overAuto = autoButton.Contains(mx, my);

// ... inside `if (pressedNow)`, after the upgrade branch:
else if (overAuto && !AutoMaxed && points >= AutoCost)
{
    points -= AutoCost;
    autoLevel++;
    autoTimer = 0F;          // restart the countdown with the new interval
    PlayClick(1.5F);
}
```

Then the timer logic, after the click handling:

```csharp
autoFlash = MathF.Max(autoFlash - dt, 0F);

if (autoLevel > 0)
{
    autoTimer += dt;
    if (autoTimer >= AutoInterval)
    {
        autoTimer %= AutoInterval;     // keep leftover time; also prevents double fires after a lag spike
        Gain();
        PlayClick(0.8F);               // lower pitch for the robot
        autoFlash = MathF.Min(0.08F, AutoInterval * 0.4F);   // the blink must never be longer than the interval
    }
}
```

Update the frames, so the button greys out / turns gold, and the big button blinks when the robot clicks:

```csharp
// frames: 0 normal, 1 pressed, 2 can't afford, 3 maxed
clickButton.SetFrame((overClick && held) || autoFlash > 0F ? 1 : 0);
autoButton.SetFrame(AutoMaxed ? 3 : points < AutoCost ? 2 : (overAuto && held ? 1 : 0));
```

(That replaces the earlier `clickButton.SetFrame(...)` line.)

And a more helpful title:

```csharp
private void UpdateTitle(IWindow wnd)
{
    string auto = AutoMaxed
        ? $"Auto: MAX (every {AutoInterval:0.#}s)"
        : autoLevel == 0
            ? $"Auto: {AutoCost} pts (every {AutoIntervals[0]:0.#}s)"
            : $"Auto: lvl {autoLevel} (every {AutoInterval:0.#}s), next {AutoCost} pts";

    string title = $"Points: {points} | +{ClickPower}/click | Upgrade: {UpgradeCost} pts | {auto}";

    if (title != lastTitle)
    {
        wnd.Title = title;
        lastTitle = title;
    }
}
```

> **Testing tip:** waiting to earn 1600 points is slow. While developing, temporarily set `private long points = 100000;`
> to test the whole auto clicker quickly. Don't forget to remove it.


## Level indicators

The auto clicker has 5 levels, so we draw 5 small squares above it: a lit square for every level bought.
This is the same sprite-sheet trick with a 2-frame image (off, on).

Constants and field:

```csharp
private const float PipWidth = 20F;
private readonly Sprite[] pips = new Sprite[AutoMaxLevel];
```

In `Start()` after creating `autoButton`:

```csharp
var pipTex = Texture2D.FromFile(Path.Combine(basePath, "pip.png"));

float pipSpacing = 26 * s;
float pipStartX = autoButton.Sprite.Position.X - pipSpacing * (AutoMaxLevel - 1) / 2F;   // center the row
float pipY = autoButton.Sprite.Position.Y - 55 * s;                                       // above the button

for (int i = 0; i < AutoMaxLevel; i++)
{
    pips[i] = new Sprite(pipTex)
    {
        Position = new Vector2(pipStartX + i * pipSpacing, pipY),
        Size = FitWidth(pipTex, 2, PipWidth * s)
    };
    SetSheetFrame(pips[i], 2, 0);
    RendererModule.Drawables.Add(pips[i]);
}
```

In `Update()`, with the other frame updates:

```csharp
for (int i = 0; i < pips.Length; i++)
{
    SetSheetFrame(pips[i], 2, i < autoLevel ? 1 : 0);    // lit if this level is bought
}
```


## A background

A background is just a big sprite that is drawn **first**.

Add this to `Start()` **right after the line `float s = fb.X / DesignWidth;`**, so it runs before any button is added to `RendererModule.Drawables` (draw order = list order):

```csharp
var bgPath = Path.Combine(basePath, "background.png");
if (File.Exists(bgPath))
{
    var bgTex = Texture2D.FromFile(bgPath);

    // "Cover" scaling: fill the whole window, keep the aspect ratio, crop what sticks out.
    float cover = MathF.Max(fb.X / (float)bgTex.Width, fb.Y / (float)bgTex.Height);
    var background = new Sprite(bgTex)
    {
        Position = new Vector2(fb.X / 2F, fb.Y / 2F),
        Size = new Vector2(bgTex.Width * cover, bgTex.Height * cover)
    };
    background.SetFrame(0, 0, bgTex.Width, bgTex.Height);
    RendererModule.Drawables.Add(background);
}
else
{
    Logger.Warning("resources/background.png not found, running without background");
}
```

Why this can never get in the way:

- It is added to the drawables list **first**, so everything else is drawn on top.
- It is not a `Button` and no code checks the mouse against it, so it can't block clicks.
- It is optional: if the file is missing, the game logs a warning and still runs.

> **Tip:** because of the order rule, if you add the background *after* the buttons, it will cover them.
> To fix a wrong draw order, change the order of the `Drawables.Add(...)` calls.


## The moving hand

Once the auto clicker is bought, a hand will move in, tap the big button, move out, and tap again. The tap happens
at exactly the moment the auto click gives you points, so what you see matches what happens.

Add `hand.png` to `clicker/resources/` (one frame, a hand **pointing left**, towards the button). It is optional:
if the file is missing the game still works without the hand.

### Constants and fields

```csharp
private const float HandWidth = 64F;
private const float HandDistance = 145F;    // how far from the button the hand waits
private const float HandAngleDeg = 0F;      // 0 = right of the button, 90 = below, -90 = above, -45 = upper right

private Sprite? handSprite;                 // the "?" means it can be null, because hand.png is optional
private Vector2 handRestPos;                // where the hand waits
private Vector2 handHitPos;                 // where the hand touches the button
private bool handHasClicked;
```

> Screen coordinates start at the top-left and **y grows downwards**. That is why 90 degrees points *down*.

### Create the hand in `Start()`

Put this **after** the background block and **after** `clickButton` has been created:

```csharp
var handPath = Path.Combine(basePath, "hand.png");
if (File.Exists(handPath))
{
    var handTex = Texture2D.FromFile(handPath);
    handSprite = new Sprite(handTex)
    {
        Size = FitWidth(handTex, 1, HandWidth * s),          // 1 frame = no sprite sheet
        Position = clickButton.Sprite.Position
    };
    handSprite.SetFrame(0, 0, handTex.Width, handTex.Height);

    // A direction (length 1) from the angle. cos gives the x part, sin the y part.
    float rad = HandAngleDeg * MathF.PI / 180F;
    var dir = new Vector2(MathF.Cos(rad), MathF.Sin(rad));

    float buttonRadius = clickButton.Sprite.Size.X * 0.5F;
    float handHalfExtent = handSprite.Size.X * 0.5F;

    // The hand touches the OUTER EDGE of the button, instead of burying its center inside the circle.
    handHitPos = clickButton.Sprite.Position + dir * (buttonRadius + handHalfExtent * 0.65F);
    handRestPos = handHitPos + dir * (HandDistance * s);
    handSprite.Position = handRestPos;

    RendererModule.Drawables.Add(handSprite);
}
else
{
    Logger.Warning("resources/hand.png not found, running without hand animation");
}
```

**Draw order again:** move the three `RendererModule.Drawables.Add(...)` lines of the *buttons* so they come
**after** this block. Then the hand is drawn *behind* the button and looks like it taps the edge. If you leave them
where they are, the hand is drawn on top of the button, which also works.

### The animation

The hand has no timer of its own. It just looks at the auto clicker's timer, so the two can never go out of sync.
`progress` is a number from 0 to 1: how far we are through the current interval.

```text
First approach (just bought):   rest ───────────────► hit            (the whole interval)

Every cycle after the first:    hit ──► rest ──► hit
                                0.0     0.5      1.0   <- progress
                                                  ^ the click happens here, when progress wraps back to 0
```

Add the two methods:

```csharp
private void UpdateHand()
{
    if (handSprite is null)
        return;                                  // no hand.png, nothing to animate

    if (autoLevel <= 0)
    {
        SetHandPosition(handRestPos);            // auto clicker not bought yet: wait outside
        return;
    }

    float progress = Math.Clamp(autoTimer / AutoInterval, 0F, 1F);

    if (!handHasClicked)
    {
        // Very first approach after buying: rest -> hit, taking the whole interval.
        SetHandPosition(Vector2.Lerp(handRestPos, handHitPos, progress));
        return;
    }

    if (progress < 0.5F)
    {
        float backT = progress / 0.5F;                                   // 0..1 during the first half
        SetHandPosition(Vector2.Lerp(handHitPos, handRestPos, backT));   // hit -> rest
    }
    else
    {
        float forwardT = (progress - 0.5F) / 0.5F;                       // 0..1 during the second half
        SetHandPosition(Vector2.Lerp(handRestPos, handHitPos, forwardT)); // rest -> hit
    }
}

private void SetHandPosition(Vector2 pos)
{
    // Round to whole pixels so the sprite doesn't shimmer.
    handSprite!.Position = new Vector2(MathF.Round(pos.X), MathF.Round(pos.Y));
}
```

`Vector2.Lerp(a, b, t)` ("linear interpolation") returns the point that is `t` of the way from `a` to `b`:
`t = 0` gives `a`, `t = 1` gives `b`, `t = 0.5` the middle. It is the most useful function for animation.

### Connect it to the game

In `Update()`, where the auto clicker fires, remember that the hand has now clicked:

```csharp
if (autoTimer >= AutoInterval)
{
    autoTimer %= AutoInterval;
    handHasClicked = true;                 // NEW
    Gain();
    ...
}
```

In the purchase branch, make the hand come in from the rest position again after every purchase (the interval changed):

```csharp
else if (overAuto && !AutoMaxed && points >= AutoCost)
{
    points -= AutoCost;
    autoLevel++;
    autoTimer = 0F;
    handHasClicked = false;                // NEW: approach from rest again
    PlayClick(1.5F);
}
```

And call the animation once per frame in `Update()`, before the frame updates:

```csharp
UpdateHand();
```

Buy the auto clicker. The hand slides in and taps the button each time you get a point. At level 5 (every 0.2 s) it taps five times per second.


## Particles

A small burst of icons flying out of the button makes every click feel great. A **particle** is just a sprite that
moves, falls, shrinks, and is deleted after a short life.

### Constants

```csharp
private const int MaxParticlesPerSpawn = 120;   // safety cap for a big ClickPower or a fast auto clicker
private const float ParticleMinWidth = 34F;     // size range
private const float ParticleMaxWidth = 54F;
private const float ParticleMinSpeed = 240F;    // start speed range (pixels per second)
private const float ParticleMaxSpeed = 460F;
private const float ParticleGravity = 300F;     // pull downwards (smaller = wider arc)
private const float ParticleMinLife = 0.55F;    // how long it lives, in seconds
private const float ParticleMaxLife = 0.95F;
```

### Fields

The particles use the scale `s` outside of `Start()`, so store it in a field. Change the lines in `Start()`:

```csharp
private float scale = 1F;          // new field

// in Start():
scale = fb.X / DesignWidth;
float s = scale;
```

```csharp
private readonly List<Particle> particles = [];
private readonly Random rng = new();
```

### A small class for one particle

```csharp
private sealed class Particle(Sprite sprite, Vector2 velocity, Vector2 baseSize, float life)
{
    public readonly Sprite Sprite = sprite;
    public readonly Vector2 BaseSize = baseSize;    // the size it started with
    public readonly float Life = life;              // total lifetime (seconds)
    public Vector2 Velocity = velocity;             // pixels per second
    public float Age;                               // seconds lived so far
}
```

### Spawning

One particle per point gained (up to the cap). We reuse the big button's picture, frame 0.

```csharp
private static float Lerp(float a, float b, float t) => a + (b - a) * t;

private void SpawnParticles(Vector2 origin, long count)
{
    if (count <= 0)
    {
        return;
    }

    int spawnCount = (int)Math.Min(count, MaxParticlesPerSpawn);
    var tex = clickButton.Sprite.Texture;

    for (int i = 0; i < spawnCount; i++)
    {
        // A random direction, speed, size and lifetime for every particle.
        float angle = (float)(rng.NextDouble() * MathF.Tau);
        float speed = Lerp(ParticleMinSpeed, ParticleMaxSpeed, (float)rng.NextDouble()) * scale;
        float width = Lerp(ParticleMinWidth, ParticleMaxWidth, (float)rng.NextDouble()) * scale;
        float life = Lerp(ParticleMinLife, ParticleMaxLife, (float)rng.NextDouble());

        Vector2 baseSize = FitWidth(tex, BigFrames, width);
        var sprite = new Sprite(tex)
        {
            Position = origin,
            Size = baseSize
        };
        SetSheetFrame(sprite, BigFrames, 0);        // frame 0 = the normal, unpressed button

        particles.Add(new Particle(
            sprite,
            velocity: new Vector2(MathF.Cos(angle) * speed, MathF.Sin(angle) * speed - 60F * scale),   // a little upwards
            baseSize: baseSize,
            life: life
        ));

        // Added last, so particles are drawn on top of the buttons.
        RendererModule.Drawables.Add(sprite);
    }
}
```

`rng.NextDouble()` gives a random number from 0 to 1, and `Lerp(min, max, t)` turns it into a random number between
`min` and `max`. `MathF.Tau` is a full circle (2π), so a random angle points anywhere.

### Moving and deleting

```csharp
private void UpdateParticles(float dt)
{
    // Loop BACKWARDS, so removing an item doesn't skip the next one.
    for (int i = particles.Count - 1; i >= 0; i--)
    {
        var p = particles[i];
        p.Age += dt;

        if (p.Age >= p.Life)
        {
            RendererModule.Drawables.Remove(p.Sprite);    // stop drawing it ...
            particles.RemoveAt(i);                        // ... and forget it
            continue;
        }

        // Gravity speeds it up downwards, then velocity moves it. Everything is multiplied by dt,
        // so it behaves the same on a slow or a fast computer.
        p.Velocity = new Vector2(p.Velocity.X, p.Velocity.Y + ParticleGravity * scale * dt);
        p.Sprite.Position = new Vector2(
            p.Sprite.Position.X + p.Velocity.X * dt,
            p.Sprite.Position.Y + p.Velocity.Y * dt
        );

        // Shrink smoothly from full size down to 0 over its lifetime.
        float t = 1F - (p.Age / p.Life);
        p.Sprite.Size = new Vector2(p.BaseSize.X * t, p.BaseSize.Y * t);
    }
}
```

> Sprites in this engine share one mesh and one shader, so creating a few dozen of them per click is cheap.

### Connect it

`Gain()` should now tell us how many points it gave, so the burst has one particle per point:

```csharp
private long Gain()
{
    long gained = ClickPower;
    points += gained;
    return gained;
}
```

In the click branch of `Update()`, spawn the burst **at the mouse**:

```csharp
if (overClick)
{
    long gained = Gain();
    PlayClick(1F);
    SpawnParticles(new Vector2(mx, my), gained);
}
```

In the auto clicker branch, spawn it **at the center of the big button**:

```csharp
long gained = Gain();
PlayClick(0.8F);
autoFlash = MathF.Min(0.08F, AutoInterval * 0.4F);
SpawnParticles(clickButton.Sprite.Position, gained);
```

Move the particles every frame (next to `UpdateHand();`):

```csharp
UpdateParticles(dt);
```

Finally clean up in `Terminate()`:

```csharp
public override void Terminate()
{
    foreach (var p in particles)
    {
        RendererModule.Drawables.Remove(p.Sprite);
    }
    particles.Clear();

    clickBuffer.Dispose();
    engine.Dispose();
}
```

Click the button. The higher your `ClickPower`, the bigger the burst.


## Sound variety

If every click plays the exact same sound, it gets boring fast. We will make the sound **deeper** and add a
**little randomness** to the pitch of every click.

Remember from the click sound section: `Pitch = 1` is the original sound, smaller numbers sound lower and slower.

### Constants

```csharp
private const float PitchModifier = 0.30F;          // scales ALL pitches: lower = deeper sound
private const float ClickPitchJitter = 0.35F;       // random +/- change around the base pitch
private const float UpgradePitchJitter = 0.08F;     // purchases vary less, so they sound "clean"
```

### The new `PlayClick`

Replace the old one:

```csharp
private void PlayClick(float basePitch, float jitter = ClickPitchJitter)
{
    float shiftedBase = basePitch * PitchModifier;                        // make it deeper
    float offset = (float)(rng.NextDouble() * 2.0 - 1.0) * jitter;        // random number from -jitter to +jitter
    float pitch = Math.Max(0.1F, shiftedBase + offset);                   // never go below 0.1
    engine.PlayOneShot(clickBuffer, new AudioOneShotSettings { Pitch = pitch });
}
```

`rng.NextDouble() * 2.0 - 1.0` turns a number from 0..1 into a number from -1..1; multiply by `jitter` and you get a random offset.
The callers don't change: `PlayClick(1F)` for the click, `PlayClick(1.5F)` for purchases, `PlayClick(0.8F)` for the robot. The base pitch decides *which kind of event* it is, the modifier decides *how deep everything is*.

To use the smaller jitter for purchases, pass it in:

```csharp
PlayClick(1.5F, UpgradePitchJitter);      // upgrade and auto clicker purchases
```

> **A note on the minimum.** With the numbers above, a normal click is `0.30 ± 0.35`, which can go below 0.1.
> Everything below 0.1 is *clamped* to exactly 0.1, so roughly one click in five (and about one auto click in three) plays at the
> same lowest pitch. If you want more variety, lower `ClickPitchJitter` or raise `PitchModifier`.
> Tuning sound by ear is normal; change the numbers and listen.


## Troubleshooting

| Problem | Cause and fix |
|---|---|
| `FileNotFoundException ... resources\button_click.png` | The file name doesn't match exactly (`button_click_.png`, or `button_click.png.png` because Windows hides extensions). Rename it, then rebuild so it is copied to `bin\Debug\net11.0\resources`. In Explorer turn on *View → Show → File name extensions*. |
| `'IWindow' does not contain a definition for 'Center'` | Missing `using Silk.NET.Windowing;`. |
| Empty window, no button | The sprite isn't in `RendererModule.Drawables`, or its `Position` is outside the window. |
| The picture shows two buttons squashed into one | You forgot `SetFrame` for that sprite (sprite sheet). |
| Transparent parts of the PNG are black or white | Blending isn't enabled. Call `EnableCapability(EnableCap.Blend)` and `BlendFunc()` in `Start()`. |
| Button looks pressed but nothing happens | You test `IsMouseButtonPressed` when you should use `WasMouseButtonPressedThisFrame`, or the hit test fails (wrong coordinates, see the high-DPI conversion). |
| Clicks land in the wrong place on a laptop with display scaling | You skipped the window → framebuffer coordinate conversion in `Update()`. |
| No sound | `click.wav` missing or misnamed, or `engine.DrainOneShotQueue()` isn't called in `Update()`, or the volume is 0. |
| Background hides the buttons | It was added to `Drawables` after the buttons. Add it first. |
| `git submodule add` says *Repository not found* | GitHub says that for private repos you can't access. Check you are logged in with the right account (Windows Credential Manager), and that you were added to the team. |
| `A git directory ... is found locally` | Re-run `git submodule add` with `--force`. |
| The hand never appears | `hand.png` is missing or misnamed (check the console for the *hand.png not found* warning), or the auto clicker isn't bought yet. The hand waits outside the button at first. |
| The hand is in the wrong place or on the wrong side | Change `HandAngleDeg`. 0 = right, 90 = below, -90 = above, -45 = upper right. Draw the hand so it points towards the button. |
| The hand is hidden behind the button | It was added to `Drawables` before the button, so it is drawn behind it. Add the hand **after** the button to draw it on top. |
| The game gets slow with lots of points | Too many particles. Lower `MaxParticlesPerSpawn`. |
| Clicks sound too low or all the same | Raise `PitchModifier`, or lower `ClickPitchJitter` (see the note in the sound variety section). |
| `InvalidOperationException: Cannot modify modules while the ModuleManager is initialized` | You called `AddModule`/`RemoveModule` after `EngineCore.Run` started. Do it before. |


## Challenges

Try these on your own to practice. Each one only needs the things you learned above.

1. **Balance it.** Change the costs and growth numbers so the full game takes about 10 minutes. The tutorial **Balance an idle game** shows how to test it in seconds.
2. **Keyboard clicker.** Make the `Space` key act like clicking the big button. Use `InputModule.Instance.WasPressedThisFrame(Key.Space)`.
3. **Bigger numbers.** Add a fourth button, "Mega upgrade", that costs a lot and gives +10 per click.
4. **Press and release.** Only trigger a button when the mouse is *released* on the same button it was pressed on. Use `WasMouseButtonReleasedThisFrame`.
5. **A second sound.** Add a different `.wav` for purchases instead of reusing the click with a higher pitch.
6. **Your own module.** Move the points/upgrade rules into a class implementing `IEngineModule` (see `ExampleModule`), register it with `ModuleManager.AddModule`, and keep `Clicker` only for input and drawing.
7. **Save progress.** Write the points and levels to a file in `Terminate()` and read them in `Start()`.
8. **Move the hand.** Change `HandAngleDeg` to `-45` so the hand comes from the upper right, then make it approach from a different side at every level.
9. **Different particles.** Load a `star.png` and use it for the particles instead of the button picture.
10. **Bigger bursts for big gains.** Make the particles bigger or faster when `gained` is large.


## Appendix: the complete code

This is the final `clicker/Clicker.cs` after all steps.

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

namespace ClickerGame;

/// <summary>
/// Demo clicker game.
///  - Big button in the middle: +ClickPower points and a click sound.
///  - Blue button (bottom left):  upgrade, increases ClickPower by 1.
///  - Orange button (bottom right): auto clicker. 5 purchases total (see the constants below).
///    The 5 pips above it show the auto clicker level.
/// There is no text renderer yet, so all numbers are shown in the window title.
/// </summary>
public sealed class Clicker : GameLogic
{
    // ---------------- Tuning ----------------
    // Upgrade: cost of level n = BaseUpgradeCost * UpgradeCostGrowth^n   (10, 15, 22, 34, 51, ...)
    private const long BaseUpgradeCost = 10;
    private const double UpgradeCostGrowth = 1.5;
    private const int PointsPerUpgrade = 1;

    // Auto clicker: after first purchase every next purchase costs double (ex: 500, 1000, 2000, 4000, 8000).
    private const long AutoBaseCost = 100;
    private const int AutoMaxLevel = 5;
    private static readonly float[] AutoIntervals = [3F, 2F, 1F, 0.5F, 0.2F];

    // Particles (in design pixels, scaled by s at runtime)
    private const int MaxParticlesPerSpawn = 120; // safety cap for high ClickPower / fast auto-clicker
    private const float ParticleMinWidth = 34F;       // was 22F
    private const float ParticleMaxWidth = 54F;       // was 36F
    private const float ParticleMinSpeed = 240F;      // was 140F
    private const float ParticleMaxSpeed = 460F;      // was 280F
    private const float ParticleGravity = 300F;       // was 420F (lighter pull = wider arc)
    private const float ParticleMinLife = 0.55F;      // was 0.35F
    private const float ParticleMaxLife = 0.95F;      // was 0.65F


    private const float PitchModifier = 0.30F;  //Generally changed sound of pitch
    private const float ClickPitchJitter = 0.35F;       // +/-% pitch change for clicking sound around the base pitch
    private const float UpgradePitchJitter = 0.08F;

    // ---------------- Layout (designed for 800x600, scaled to the framebuffer) ----------------
    private const float DesignWidth = 800F;
    // Frame sizes are read from the images (sheet width / frame count), so any art size works.
    // Each button is drawn with this width in design pixels (height keeps the art's aspect ratio).
    private const float BigWidth = 220F;
    private const float WideWidth = 200F;
    private const float PipWidth = 20F;
    private const int BigFrames = 2;   // normal, pressed
    private const int WideFrames = 4;  // normal, pressed, can't afford, maxed
    private const int PipFrames = 2;   // off, on


    private const float HandWidth = 64F;
    private const float HandDistance = 145F; // how far out from the button center the hand rests
    private const float HandAngleDeg = 0; // upper-right approach angle

    private Sprite? handSprite;
    private Vector2 handRestPos;
    private Vector2 handHitPos;
    private bool handHasClicked;

    // ---------------- Resources ----------------
    private AudioEngine engine = null!;
    private AudioBuffer clickBuffer = null!;

    private Button clickButton = null!;
    private Button upgradeButton = null!;
    private Button autoButton = null!;
    private readonly Sprite[] pips = new Sprite[AutoMaxLevel];
    private readonly List<Particle> particles = [];
    private readonly Random rng = new();

    // ---------------- State ----------------
    private readonly Stopwatch frameTimer = new();
    private float scale = 1F;
    private long points;
    private int upgradeLevel;
    private int autoLevel;
    private float autoTimer;
    private float autoFlash; // keeps the big button "pressed" for a moment when the auto clicker fires
    private string lastTitle = "";

    private long ClickPower => 1 + upgradeLevel * (upgradeLevel + 1) / 2 * PointsPerUpgrade;
    private long UpgradeCost => (long)Math.Round(BaseUpgradeCost * Math.Pow(UpgradeCostGrowth, upgradeLevel));
    private bool AutoMaxed => autoLevel >= AutoMaxLevel;
    private long AutoCost => AutoBaseCost << autoLevel;
    private float AutoInterval => AutoIntervals[Math.Clamp(autoLevel - 1, 0, AutoIntervals.Length - 1)]; // only valid when autoLevel > 0

    public override void Start()
    {
        var wnd = WindowManager.GameWindow!;
        wnd.Center();
        GraphicsEnvironment.GetAPI().EnableCapability(EnableCap.Blend);
        GraphicsEnvironment.GetAPI().BlendFunc();

        var basePath = Path.Combine(AppContext.BaseDirectory, "resources");

        using (var log = new ScopedLog("init audio engine"))
        {
            engine = AudioModule.Instance.CreateEngine();
            engine.Volume = 0.3F;
        }

        using (var log = new ScopedLog("load sfx"))
        {
            clickBuffer = engine.LoadFileToBuffer(Path.Combine(basePath, "click.wav"));
        }

        // Sprites are positioned in framebuffer pixels (that's what Sprite.Draw projects with),
        // so on HiDPI screens everything is scaled up to keep the same look.
        var fb = wnd.FramebufferSize;
        scale = fb.X / DesignWidth;
        float s = scale;
        float cx = fb.X / 2F;

        using (var log = new ScopedLog("load sprites"))
        {
            var clickTex = Texture2D.FromFile(Path.Combine(basePath, "button_click.png"));
            var upgradeTex = Texture2D.FromFile(Path.Combine(basePath, "button_upgrade.png"));
            var autoTex = Texture2D.FromFile(Path.Combine(basePath, "button_auto.png"));
            var pipTex = Texture2D.FromFile(Path.Combine(basePath, "pip.png"));

            clickButton = new Button(clickTex, BigFrames, new Vector2(cx, fb.Y / 2F), BigWidth * s, round: true);
            upgradeButton = new Button(upgradeTex, WideFrames, new Vector2(cx - 160 * s, fb.Y - 100 * s), WideWidth * s);
            autoButton = new Button(autoTex, WideFrames, new Vector2(cx + 160 * s, fb.Y - 100 * s), WideWidth * s);

            float pipSpacing = 26 * s;
            float pipStartX = autoButton.Sprite.Position.X - pipSpacing * (AutoMaxLevel - 1) / 2F;
            float pipY = autoButton.Sprite.Position.Y - 55 * s;
            for (int i = 0; i < AutoMaxLevel; i++)
            {
                pips[i] = new Sprite(pipTex)
                {
                    Position = new Vector2(pipStartX + i * pipSpacing, pipY),
                    Size = FitWidth(pipTex, PipFrames, PipWidth * s)
                };
                SetSheetFrame(pips[i], PipFrames, 0);
            }
        }

        // Background goes in FIRST so everything else is drawn on top of it.
        // It is optional and has no hit test, so it can never block a click.
        var bgPath = Path.Combine(basePath, "background.png");
        if (File.Exists(bgPath))
        {
            var bgTex = Texture2D.FromFile(bgPath);
            // "cover" scaling: fills the whole window, keeps the aspect ratio, extra is cropped by the window edge.
            float cover = MathF.Max(fb.X / (float)bgTex.Width, fb.Y / (float)bgTex.Height);
            var background = new Sprite(bgTex)
            {
                Position = new Vector2(fb.X / 2F, fb.Y / 2F),
                Size = new Vector2(bgTex.Width * cover, bgTex.Height * cover)
            };
            background.SetFrame(0, 0, bgTex.Width, bgTex.Height);
            RendererModule.Drawables.Add(background);
        }
        else
        {
            Logger.Warning("resources/background.png not found, running without background");
        }

        // Auto clicker hand.
        var handPath = Path.Combine(basePath, "hand.png");
        if (File.Exists(handPath))
        {
            var handTex = Texture2D.FromFile(handPath);
            handSprite = new Sprite(handTex)
            {
                Size = FitWidth(handTex, 1, HandWidth * s),
                Position = clickButton.Sprite.Position
            };
            handSprite.SetFrame(0, 0, handTex.Width, handTex.Height);

            float rad = HandAngleDeg * MathF.PI / 180F;
            var dir = new Vector2(MathF.Cos(rad), MathF.Sin(rad));

            float buttonRadius = clickButton.Sprite.Size.X * 0.5F;
            float handHalfExtent = handSprite.Size.X * 0.5F;

            // Touch the outer edge instead of burying the sprite center inside the circle.
            handHitPos = clickButton.Sprite.Position + dir * (buttonRadius + handHalfExtent * 0.65F);
            handRestPos = handHitPos + dir * (HandDistance * s);
            handSprite.Position = handRestPos;

            RendererModule.Drawables.Add(handSprite);
        }
        else
        {
            Logger.Warning("resources/hand.png not found, running without hand animation");
        }

        RendererModule.Drawables.Add(clickButton.Sprite);
        RendererModule.Drawables.Add(upgradeButton.Sprite);
        RendererModule.Drawables.Add(autoButton.Sprite);
        foreach (var pip in pips)
        {
            RendererModule.Drawables.Add(pip);
        }

        frameTimer.Restart();
    }

    public override void Terminate()
    {
        foreach (var p in particles)
        {
            RendererModule.Drawables.Remove(p.Sprite);
        }
        particles.Clear();

        clickBuffer.Dispose();
        engine.Dispose();
    }

    public override void Update()
    {
        engine.DrainOneShotQueue();

        var dt = (float)frameTimer.Elapsed.TotalSeconds;
        frameTimer.Restart();

        var input = InputModule.Instance;
        var wnd = WindowManager.GameWindow!;

        // Mouse is in window pixels, sprites are in framebuffer pixels (differs on HiDPI screens).
        var mouse = input.MousePosition;
        float mx = mouse.X * wnd.FramebufferSize.X / wnd.Size.X;
        float my = mouse.Y * wnd.FramebufferSize.Y / wnd.Size.Y;

        bool held = input.IsMouseButtonPressed(MouseButton.Left);
        bool pressedNow = input.WasMouseButtonPressedThisFrame(MouseButton.Left);

        bool overClick = clickButton.Contains(mx, my);
        bool overUpgrade = upgradeButton.Contains(mx, my);
        bool overAuto = autoButton.Contains(mx, my);

        // ---- clicks ----
        if (pressedNow)
        {
            if (overClick)
            {
                long gained = Gain();
                PlayClick(1F);
                SpawnParticles(new Vector2(mx, my), gained);
            }
            else if (overUpgrade && points >= UpgradeCost)
            {
                points -= UpgradeCost;
                upgradeLevel++;
                PlayClick(1.5F);
            }
            else if (overAuto && !AutoMaxed && points >= AutoCost)
            {
                points -= AutoCost;
                autoLevel++;
                autoTimer = 0F;
                handHasClicked = false; // first click after buying/upgrading approaches from rest
                PlayClick(1.5F);
            }
        }

        // ---- auto clicker ----
        autoFlash = MathF.Max(autoFlash - dt, 0F);
        if (autoLevel > 0)
        {
            autoTimer += dt;
            if (autoTimer >= AutoInterval)
            {
                autoTimer %= AutoInterval;
                handHasClicked = true;
                long gained = Gain();
                PlayClick(0.8F);
                autoFlash = MathF.Min(0.08F, AutoInterval * 0.4F);
                SpawnParticles(clickButton.Sprite.Position, gained);
            }
        }

        // ---- particles ----
        UpdateParticles(dt);
        UpdateHand();

        // ---- visuals (frames: 0 normal, 1 pressed, 2 can't afford, 3 maxed) ----
        clickButton.SetFrame((overClick && held) || autoFlash > 0F ? 1 : 0);
        upgradeButton.SetFrame(points < UpgradeCost ? 2 : (overUpgrade && held ? 1 : 0));
        autoButton.SetFrame(AutoMaxed ? 3 : points < AutoCost ? 2 : (overAuto && held ? 1 : 0));
        for (int i = 0; i < pips.Length; i++)
        {
            SetSheetFrame(pips[i], PipFrames, i < autoLevel ? 1 : 0);
        }

        UpdateTitle(wnd);
    }

    private void SpawnParticles(Vector2 origin, long count)
    {
        if (count <= 0)
        {
            return;
        }

        int spawnCount = (int)Math.Min(count, MaxParticlesPerSpawn);
        var tex = clickButton.Sprite.Texture;

        for (int i = 0; i < spawnCount; i++)
        {
            float angle = (float)(rng.NextDouble() * MathF.Tau);
            float speed = Lerp(ParticleMinSpeed, ParticleMaxSpeed, (float)rng.NextDouble()) * scale;
            float width = Lerp(ParticleMinWidth, ParticleMaxWidth, (float)rng.NextDouble()) * scale;
            float life = Lerp(ParticleMinLife, ParticleMaxLife, (float)rng.NextDouble());

            Vector2 baseSize = FitWidth(tex, BigFrames, width);
            var sprite = new Sprite(tex)
            {
                Position = origin,
                Size = baseSize
            };
            // Use frame 0 (the normal, unpressed button sprite).
            SetSheetFrame(sprite, BigFrames, 0);

            particles.Add(new Particle(
                sprite,
                velocity: new Vector2(MathF.Cos(angle) * speed, MathF.Sin(angle) * speed - 60F * scale),
                baseSize: baseSize,
                life: life
            ));

            // Added last so particles render on top of the buttons.
            RendererModule.Drawables.Add(sprite);
        }
    }

    private void UpdateParticles(float dt)
    {
        for (int i = particles.Count - 1; i >= 0; i--)
        {
            var p = particles[i];
            p.Age += dt;

            if (p.Age >= p.Life)
            {
                RendererModule.Drawables.Remove(p.Sprite);
                particles.RemoveAt(i);
                continue;
            }

            // Apply simple gravity and move.
            p.Velocity = new Vector2(p.Velocity.X, p.Velocity.Y + ParticleGravity * scale * dt);
            p.Sprite.Position = new Vector2(
                p.Sprite.Position.X + p.Velocity.X * dt,
                p.Sprite.Position.Y + p.Velocity.Y * dt
            );

            // Shrink smoothly to 0 over the particle's lifetime.
            float t = 1F - (p.Age / p.Life);
            p.Sprite.Size = new Vector2(p.BaseSize.X * t, p.BaseSize.Y * t);
        }
    }

    private static float Lerp(float a, float b, float t) => a + (b - a) * t;

    // Size that has the given width and keeps the aspect ratio of one frame of the sheet.
    private static Vector2 FitWidth(Texture2D tex, int frames, float width)
    {
        float frameW = tex.Width / frames;
        return new Vector2(width, width * tex.Height / frameW);
    }

    // Selects frame `index` of a horizontal sprite sheet that has `frames` equally wide frames.
    private static void SetSheetFrame(Sprite sprite, int frames, int index)
    {
        int w = sprite.Texture.Width / frames;
        sprite.SetFrame(index * w, 0, w, sprite.Texture.Height);
    }

    private long Gain()
    {
        long gained = ClickPower;
        points += gained;
        return gained;
    }

    private void PlayClick(float basePitch, float jitter = ClickPitchJitter)
    {
        float shiftedBase = basePitch * PitchModifier;
        float offset = (float)(rng.NextDouble() * 2.0 - 1.0) * jitter;
        float pitch = Math.Max(0.1F, shiftedBase + offset);
        engine.PlayOneShot(clickBuffer, new AudioOneShotSettings { Pitch = pitch });
    }

    // HUD lives in the window title. (Because there is no text renderer yet in time of creation of this demo)
    private void UpdateTitle(IWindow wnd)
    {
        string auto = AutoMaxed
            ? $"Auto: MAX (every {AutoInterval:0.#}s)"
            : autoLevel == 0
                ? $"Auto: {AutoCost} pts (every {AutoIntervals[0]:0.#}s)"
                : $"Auto: lvl {autoLevel} (every {AutoInterval:0.#}s), next {AutoCost} pts";

        string title = $"Points: {points} | +{ClickPower}/click | Upgrade: {UpgradeCost} pts | {auto}";

        // Only touch the window when the text really changed.
        if (title != lastTitle)
        {
            wnd.Title = title;
            lastTitle = title;
        }
    }

    private sealed class Particle(Sprite sprite, Vector2 velocity, Vector2 baseSize, float life)
    {
        public readonly Sprite Sprite = sprite;
        public readonly Vector2 BaseSize = baseSize;
        public readonly float Life = life;
        public Vector2 Velocity = velocity;
        public float Age;
    }

    /// <summary>A sprite with a multi-frame horizontal sheet and a hit test.</summary>
    private sealed class Button
    {
        public readonly Sprite Sprite;
        private readonly int frames;
        private readonly bool round;

        public Button(Texture2D texture, int frames, Vector2 position, float width, bool round = false)
        {
            this.frames = frames;
            this.round = round;
            Sprite = new Sprite(texture)
            {
                Position = position,
                Size = FitWidth(texture, frames, width)
            };
            SetFrame(0);
        }

        public void SetFrame(int index) => SetSheetFrame(Sprite, frames, index);

        // Sprite.Position is the CENTER of the sprite.
        public bool Contains(float x, float y)
        {
            float dx = x - Sprite.Position.X;
            float dy = y - Sprite.Position.Y;

            if (round)
            {
                float r = Sprite.Size.X * 0.5F; // circle = inscribed in the frame
                return dx * dx + dy * dy <= r * r;
            }

            return MathF.Abs(dx) <= Sprite.Size.X / 2F && MathF.Abs(dy) <= Sprite.Size.Y / 2F;
        }
    }

    private void UpdateHand()
    {
        if (handSprite is null)
            return;

        if (autoLevel <= 0)
        {
            SetHandPosition(handRestPos);
            return;
        }

        float progress = Math.Clamp(autoTimer / AutoInterval, 0F, 1F);

        if (!handHasClicked)
        {
            // Very first approach: 0 -> 1 goes rest -> hit (takes full AutoInterval).
            SetHandPosition(Vector2.Lerp(handRestPos, handHitPos, progress));
            return;
        }

        // Repeating cycle:
        // 0.0 -> 0.5: hit -> rest (takes half of AutoInterval)
        // 0.5 -> 1.0: rest -> hit (takes half of AutoInterval)
        if (progress < 0.5F)
        {
            float backT = progress / 0.5F;
            SetHandPosition(Vector2.Lerp(handHitPos, handRestPos, backT));
        }
        else
        {
            float forwardT = (progress - 0.5F) / 0.5F;
            SetHandPosition(Vector2.Lerp(handRestPos, handHitPos, forwardT));
        }
    }

    private void SetHandPosition(Vector2 pos)
    {
        handSprite!.Position = new Vector2(
            MathF.Round(pos.X),
            MathF.Round(pos.Y)
        );
    }
}
```
