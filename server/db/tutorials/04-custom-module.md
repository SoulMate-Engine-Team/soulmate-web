---
title: Write your own engine module
summary: Implement IEngineModule to add a reusable system to the engine, register it next to the built-in modules, and keep game rules out of your GameLogic class.
difficulty: advanced
minutes: 30
author: volkanzeki
modules: ModuleManager, EngineCore
---
Anything the engine does through a module, your game can do too. A module is a good home for a system that:

- several games could reuse (saving, settings, achievements, analytics), or
- has a clear **start** and **end** (open a file / save it, connect / disconnect).

In this tutorial we build a `SaveModule` that loads a small key-value save file when the engine starts and writes it
back when the engine shuts down. Then we use it to keep the Clicker's score between runs.

> Look at `ExampleModule.cs` in the engine source for the smallest possible module.

## The interface

A module is any class that implements `IEngineModule`:

```csharp
public interface IEngineModule
{
    void Initialize();
    void Terminate();
}
```

- `Initialize()` runs once when the engine starts, **before** your game's `Start()`.
- `Terminate()` runs once when the engine shuts down.

The built-in modules are reached through a static `Instance` (`InputModule.Instance`, `AudioModule.Instance`).
We follow the same pattern, so there is exactly one save module and every class can find it.

## Write the module

`game/SaveModule.cs`:

```csharp
using SoulMate.Logging;
using SoulMate.Modules;

namespace MyGameNamespace;

/// <summary>Keeps named numbers (score, level, settings) in a text file between runs.</summary>
public sealed class SaveModule : IEngineModule
{
    public static SaveModule Instance { get; } = new();

    private readonly Dictionary<string, long> values = new();
    private string path = "";

    private SaveModule() { }   // only the Instance above can exist

    public void Initialize()
    {
        // A per-user folder, so the save survives rebuilding or moving the game.
        var folder = Path.Combine(
            Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "SoulMateGames");
        Directory.CreateDirectory(folder);
        path = Path.Combine(folder, "save.txt");

        if (!File.Exists(path))
        {
            return;
        }

        foreach (var line in File.ReadAllLines(path))
        {
            var parts = line.Split('=', 2);
            if (parts.Length == 2 && long.TryParse(parts[1], out long value))
            {
                values[parts[0]] = value;
            }
        }
    }

    public void Terminate() => Save();

    public void Save()
    {
        var lines = values.Select(pair => $"{pair.Key}={pair.Value}");
        File.WriteAllLines(path, lines);
        Logger.Warning($"saved {values.Count} value(s) to {path}");
    }

    public long Get(string key, long fallback = 0) => values.TryGetValue(key, out long v) ? v : fallback;

    public void Set(string key, long value) => values[key] = value;
}
```

Design choices worth noticing:

- **The module knows nothing about any game.** It stores numbers by name. That is what makes it reusable.
- **Loading happens in `Initialize()`**, so the data is ready before the game's `Start()` runs.
- **Writing happens in `Save()`**, which `Terminate()` also calls, so the file is written once at the end instead of on every change.
- `Logger.Warning` is the engine's logger. It is used here only so you can see in the console where the file went.

## Register it

In `Program.cs`, add your module before the engine starts:

```csharp
ModuleManager.UseDefaults();
ModuleManager.AddModule(SaveModule.Instance);

EngineCore.Run(new Clicker(), WindowOptions.Default with { Size = new(800, 600) });
```

The usual rules apply: register **before** `EngineCore.Run`, and modules are initialized in the order you add them.

## Use it from the game

In the Clicker's `Start()`, read the saved values:

```csharp
points = SaveModule.Instance.Get("points");
upgradeLevel = (int)SaveModule.Instance.Get("upgradeLevel");
autoLevel = (int)SaveModule.Instance.Get("autoLevel");
```

and in `Terminate()`, hand the current values to the module:

```csharp
SaveModule.Instance.Set("points", points);
SaveModule.Instance.Set("upgradeLevel", upgradeLevel);
SaveModule.Instance.Set("autoLevel", autoLevel);
SaveModule.Instance.Save();
```

Calling `Save()` yourself makes the order irrelevant: the values are written even if the engine terminates its
modules before your game's `Terminate()` runs.

Run the game, earn some points, close the window and start it again: you continue where you left off.

## Keep game rules out of GameLogic

The same idea works for game rules. The Clicker's points, upgrade costs and auto clicker timing could live in an
`EconomyModule`, leaving the `Clicker` class responsible only for input and drawing. Benefits:

- The rules can be unit tested without opening a window.
- Another game (or a second screen) can reuse the same economy.
- `Clicker.cs` gets much shorter and easier to read.

A good rule of thumb: **if it needs the screen or the mouse, it belongs in `GameLogic`; if it is pure data or rules,
it can be a module (or a plain class).**

## Checklist

- [ ] The class implements both `Initialize()` and `Terminate()`.
- [ ] There is one instance, reachable through `Instance`.
- [ ] It is added with `ModuleManager.AddModule(...)` **before** `EngineCore.Run`.
- [ ] Games that don't register it don't use it.
- [ ] It does not depend on other modules. If it must, register those first and say so in a comment.

## Challenges

1. Save floating-point settings too (volume, for example) by storing `double` values.
2. Write the file to a temporary name first and rename it at the end, so a crash during saving can't corrupt the save.
3. Build an `AchievementModule` that the Clicker notifies (`Unlock("first-upgrade")`) and that logs each new achievement.
