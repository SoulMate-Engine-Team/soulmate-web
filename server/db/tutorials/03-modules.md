---
title: Choose the modules your game uses
summary: How the engine is split into modules, what UseDefaults registers, how to register only what you need, and the rules that keep it working.
difficulty: beginner
minutes: 10
author: volkanzeki
modules: ModuleManager, EngineCore, RendererModule, InputModule, AudioModule
---
SoulMate is built from independent **modules**. Each one does one job and does not depend on the others. Your game
decides which ones are loaded, so a game only pays for the features it uses.

## The built-in modules

| Module | Job | Access it with |
|---|---|---|
| `RendererModule` | Draws everything in its `Drawables` list, every frame | `RendererModule.Drawables` |
| `InputModule` | Keyboard and mouse state | `InputModule.Instance` |
| `AudioModule` | Creates audio engines that load and play sounds | `AudioModule.Instance` |

Every module implements the same small interface:

```csharp
public interface IEngineModule
{
    void Initialize();
    void Terminate();
}
```

Things that every game needs, like the window (`WindowManager`), the main loop (`EngineCore`) and the module
registry itself (`ModuleManager`), are part of the core, not modules.

## Register the default set

The shortcut registers the renderer, audio and input:

```csharp
ModuleManager.UseDefaults();   // Renderer + Audio + Input
EngineCore.Run(new MyGame(), WindowOptions.Default);
```

Both official demos in the tutorials (Clicker and Snake) start like this.

## Register only what you need

To leave something out, add modules one by one instead:

```csharp
ModuleManager.AddModule(RendererModule.Instance);
ModuleManager.AddModule(InputModule.Instance);
// no AudioModule: a silent game

EngineCore.Run(new MyGame(), WindowOptions.Default);
```

Snake, for example, never plays a sound. It could drop `AudioModule` this way and the audio system would never be started.

## The rules

1. **Register before `EngineCore.Run(...)`.** Once the engine has started, the module list is locked. Calling
   `AddModule` or `RemoveModule` afterwards throws
   `InvalidOperationException: Cannot modify modules while the ModuleManager is initialized`.
2. **Order matters.** Modules are initialized in the order you added them, and terminated in the same order.
3. **Don't use what you didn't register.** A game without `AudioModule` must not call `AudioModule.Instance`.
4. **`Start()` runs after every module is initialized.** In your `GameLogic.Start()` you can safely use any module you registered.

## Where modules fit in the main loop

```text
initialize every registered module (in the order added)
Start()
repeat until the window is closed:
    handle window events (InputModule updates its state here)
    Update()
    draw every item in RendererModule.Drawables, in list order
Terminate()
```

When the window closes, the modules are terminated too (in the order they were added).

This is why input is read inside `Update()`, and why whatever you add to `RendererModule.Drawables` first ends up
at the back.

## Next

- To add your own system to this list, read **Write your own engine module**.
- To see all three default modules used in one game, follow **Make your first game: a Clicker**.
