---
title: Scenes and menus with the drawables list
summary: Build a menu, a pause overlay and game-over screens with a scene enum and RendererModule.Drawables, the way the Snake demo does it.
difficulty: intermediate
minutes: 20
author: alarakilicarslan
modules: RendererModule, InputModule, WindowManager
---
Most games have more than one screen: a menu, the game itself, a pause screen, a game-over screen. SoulMate games are
code-first, so a "scene" is not a file. It is two simple ideas working together:

1. **A variable that says which scene is active**, so `Update()` knows what the keys do.
2. **The contents of `RendererModule.Drawables`**, which *is* what is on screen.

## The scene variable

```csharp
enum Scene { Menu, Playing, Paused, Lost, Won }

private Scene scene = Scene.Menu;
```

`Update()` reads the input once, then lets the current scene decide what it means:

```csharp
public override void Update()
{
    var dt = (float)frameTimer.Elapsed.TotalSeconds;
    frameTimer.Restart();

    var input = InputModule.Instance;
    bool enter = input.WasPressedThisFrame(Key.Enter);
    bool pause = input.WasPressedThisFrame(Key.P);
    bool escape = input.WasPressedThisFrame(Key.Escape);

    switch (scene)
    {
        case Scene.Menu:
            if (enter) StartGame();
            break;

        case Scene.Playing:
            if (pause || escape) PauseGame();
            else PlayFrame(dt);                  // the game only runs here
            break;

        case Scene.Paused:
            if (pause) ResumeGame();
            else if (escape) ShowMenu();
            break;

        case Scene.Lost:
        case Scene.Won:
            if (enter) StartGame();
            else if (escape) ShowMenu();
            break;
    }
}
```

(Snake writes the same logic with `if / else if`; a `switch` reads better as the number of scenes grows.)

Menu actions use `WasPressedThisFrame`: Enter on the "lost" screen must restart **once**, not every frame while held.

## The screen is the list

Every scene change is a small change to `RendererModule.Drawables`:

```csharp
private void ShowMenu()
{
    RendererModule.Drawables.Clear();
    RendererModule.Drawables.Add(menuScreen);
    RendererModule.Drawables.Add(quitButton);
    scene = Scene.Menu;
}

private void StartGame()
{
    RendererModule.Drawables.Clear();
    // ... reset the game state, then add the board, the snake, the food and the HUD in back-to-front order
    scene = Scene.Playing;
}
```

**Overlays** are added on top of what is already there, instead of clearing:

```csharp
private void PauseGame()
{
    RendererModule.Drawables.Add(pauseScreen);     // last item = drawn on top of the frozen game
    scene = Scene.Paused;
}

private void ResumeGame()
{
    RendererModule.Drawables.Remove(pauseScreen);
    scene = Scene.Playing;
}

private void LoseGame()
{
    resultText.Text = $"POINTS {points}";
    RendererModule.Drawables.Add(lostScreen);
    RendererModule.Drawables.Add(resultText);      // text on top of the overlay
    scene = Scene.Lost;
}
```

Snake's overlay images (`pause.png`, `lost.png`, `won.png`) are partly transparent, so the game stays visible underneath.

## Rules that keep scenes simple

- **Load everything once in `Start()`.** Scene changes only add and remove sprites that already exist. That is why
  switching scenes is instant.
- **One method per transition** (`ShowMenu`, `StartGame`, `PauseGame`...), and each one sets `scene` at the end.
  Never change `scene` anywhere else.
- **`StartGame` resets everything**: positions, counters, timers. Then "play again" is just calling it again.
- **Only the playing scene runs game logic.** Pausing then needs no special code: the logic simply isn't called.
- **Back to front.** When building a screen, add the background first and text last.

## Buttons in a scene

Snake's menu has a Quit button that reacts to the mouse. It only exists in the menu's drawables, and its hover check
runs only in the menu branch of `Update()`:

```csharp
case Scene.Menu:
    bool hovering = MouseOver(quitButton);
    quitButton.SetFrame(hovering ? 80 : 0, 0, 80, 24);

    if (enter) StartGame();
    else if (hovering && input.WasMouseButtonPressedThisFrame(MouseButton.Left))
        WindowManager.GameWindow!.Close();     // ends the engine loop; Terminate() runs
    break;
```

Checking buttons only in the scene where they are visible prevents a classic bug: clicking where an invisible button is.

## Write the transitions down first

Before writing code, list which scenes exist and what moves between them. Snake's:

| From | Input or event | To | Method |
|---|---|---|---|
| Menu | Enter | Playing | `StartGame()` |
| Menu | click Quit | (window closes) | `Close()` |
| Playing | P or Esc | Paused | `PauseGame()` |
| Playing | hit a wall or itself | Lost | `LoseGame()` |
| Playing | 25th piece of food | Won | `WinGame()` |
| Paused | P | Playing | `ResumeGame()` |
| Paused | Esc | Menu | `ShowMenu()` |
| Lost / Won | Enter | Playing | `StartGame()` |
| Lost / Won | Esc | Menu | `ShowMenu()` |

Every row is one transition method; every "From" scene is one `case` in `Update()`.

## Challenges

1. Add a **countdown** scene (3, 2, 1) between the menu and the game, using a timer and a `BitmapText`.
2. Add a **settings** scene reachable from the menu with a volume option.
3. Fade between scenes: add a full-window black sprite on top and change its frame or size over a few frames.
4. When the game window loses focus, switch to `Paused` automatically.
