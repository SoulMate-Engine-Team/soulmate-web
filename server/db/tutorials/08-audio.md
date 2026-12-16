---
title: Play sound effects
summary: Create an audio engine, load sounds into buffers once, play one-shots with different pitches, and clean up when the game ends.
difficulty: beginner
minutes: 15
author: berksonmezates
modules: AudioModule
---
Sound comes from the `AudioModule`. It is registered by `ModuleManager.UseDefaults()`; if you register modules by
hand, add `AudioModule.Instance` (see **Choose the modules your game uses**).

```csharp
using SoulMate.Logging;          // ScopedLog (optional)
using SoulMate.Modules;          // AudioModule
using SoulMate.Modules.Audio;    // AudioEngine, AudioBuffer, AudioOneShotSettings
```

## The pieces

| Object | What it is | How many |
|---|---|---|
| `AudioEngine` | Plays sounds, has a master `Volume` | Usually one per game |
| `AudioBuffer` | One sound file, loaded into memory | One per sound file |
| One-shot | One playback of a buffer, with its own settings | As many as you like, they can overlap |

## Create the engine and load sounds

In `Start()`:

```csharp
private AudioEngine engine = null!;
private AudioBuffer clickBuffer = null!;

public override void Start()
{
    var basePath = Path.Combine(AppContext.BaseDirectory, "resources");

    engine = AudioModule.Instance.CreateEngine();
    engine.Volume = 0.3F;                       // 0 = silent, 1 = full volume

    clickBuffer = engine.LoadFileToBuffer(Path.Combine(basePath, "click.wav"));
}
```

Load every sound **once**, in `Start()`. Loading reads and decodes the file, which is far too slow to do in `Update()`.

To see in the console what is slow or what crashed during loading, wrap it in a `ScopedLog`. It prints a line when the
block starts and when it ends:

```csharp
using (var log = new ScopedLog("load sfx"))
{
    clickBuffer = engine.LoadFileToBuffer(Path.Combine(basePath, "click.wav"));
}
```

## Play a sound

```csharp
engine.PlayOneShot(clickBuffer, new AudioOneShotSettings { Pitch = 1F });
```

and, **at the top of every `Update()`**:

```csharp
engine.DrainOneShotQueue();
```

`PlayOneShot` queues the sound; `DrainOneShotQueue` lets the audio engine start what was queued. If you forget it,
nothing plays.

## One sound, many meanings: pitch

`Pitch` changes how high the sound is (`1` = original). The Clicker uses a single click sound for three events:

| Event | Pitch | Feels like |
|---|---|---|
| Clicking the big button | `1.0` | Normal click |
| Buying an upgrade | `1.5` | Higher: a reward |
| The auto clicker firing | `0.8` | Lower: a robot |

```csharp
private void PlayClick(float pitch)
{
    engine.PlayOneShot(clickBuffer, new AudioOneShotSettings { Pitch = pitch });
}
```

A small random variation stops a sound that plays very often from getting tiring:

```csharp
private static readonly Random rnd = new();

PlayClick(0.95F + (float)rnd.NextDouble() * 0.1F);    // between 0.95 and 1.05
```

## Clean up

Audio buffers and engines hold native resources. Free them in `Terminate()`, buffers first:

```csharp
public override void Terminate()
{
    clickBuffer.Dispose();
    engine.Dispose();
}
```

## Adding sound to Snake

Snake doesn't play sounds, but `UseDefaults()` already registers the audio module, so you can add them with what you learned here:

1. Add `using SoulMate.Modules.Audio;` and fields for the engine and two buffers (`eat.wav`, `lose.wav`).
2. Create the engine and load both buffers in `Start()`.
3. Call `engine.DrainOneShotQueue()` at the top of `Update()`.
4. Play `eat` in `EatFood()` (try raising the pitch with each level: `1F + snake.Frame * 0.1F`) and `lose` in `LoseGame()`.
5. Dispose everything in `Terminate()`.

## Troubleshooting

| Problem | Fix |
|---|---|
| No sound at all | `DrainOneShotQueue()` isn't called in `Update()`, the volume is 0, or the file is missing/misnamed. |
| `FileNotFoundException` | The `.wav` isn't in `resources`, or the `.csproj` doesn't copy `resources` to the output folder. |
| A stutter every time a sound plays | You are loading the file in `Update()`. Load it once in `Start()`. |
| `AudioModule.Instance` fails | The audio module isn't registered. Use `UseDefaults()` or add it with `AddModule`. |
| Sounds are too loud on top of each other | Lower `engine.Volume`, or don't play the same sound more than once per frame. |
