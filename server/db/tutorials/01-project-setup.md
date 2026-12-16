---
title: Set up a game project
summary: Create a new game that uses SoulMate: the engine as a Git submodule, the .csproj settings, a resources folder and your first run.
difficulty: beginner
minutes: 15
author: ardagonuldinc
modules: EngineCore, ModuleManager, WindowManager
---
SoulMate has no editor and no installer. A SoulMate game is an ordinary .NET console project that **references the engine's
source code**. This guide sets up that project once, so the other tutorials can start from it.

At the end you will have this layout:

```text
my-game/                      <- your game repository
├── soulmate-engine-main/     <- the engine (a Git submodule)
├── game/
│   ├── Game.csproj
│   ├── Program.cs
│   ├── MyGame.cs
│   └── resources/            <- images and sounds
└── .gitignore
```

## Install the tools

You need:

- The **.NET SDK** version the engine targets (`net11.0`). Check with `dotnet --version`. Download it from dot.net.
- **Git**.
- **Access to the engine repository** `SoulMate-Engine-Team/soulmate-engine-main`. It is private: ask the core team to add your GitHub account.
- Any editor: Visual Studio, Rider or VS Code (with the C# Dev Kit extension).

## Add the engine as a submodule

```bash
mkdir my-game
cd my-game
git init
git submodule add -b development https://github.com/SoulMate-Engine-Team/soulmate-engine-main.git soulmate-engine-main
```

A **submodule** keeps the engine as its own repository inside yours, pinned to an exact commit. Your game always builds
against the engine version you tested with, and updating is a deliberate step:

```bash
cd soulmate-engine-main
git pull origin development
cd ..
git add soulmate-engine-main
git commit -m "Update engine"
```

Anyone who clones your game later needs the `--recurse-submodules` flag:

```bash
git clone --recurse-submodules <your-game-repo-url>
```

If they forgot it, the `soulmate-engine-main` folder is empty. Fix it with `git submodule update --init`.

## Create the game project

```bash
dotnet new console -o game
dotnet new gitignore
mkdir game/resources
```

Rename `game/game.csproj` to `game/Game.csproj` if you like, and replace its contents:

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
    <None Update="resources\**" CopyToOutputDirectory="PreserveNewest" />
  </ItemGroup>
</Project>
```

| Line | Why |
|---|---|
| `TargetFramework net11.0` | Must match the engine. |
| `ProjectReference` | Builds the engine together with your game and lets you use its classes. |
| `None Update="resources\**"` | Copies every file in `resources` next to the built `.exe`, so the game finds its files no matter which folder it is started from. |
| `AllowUnsafeBlocks` | Only needed if your own code uses `unsafe` (the Clicker tutorial keeps it on). |

## Write the smallest possible game

`game/Program.cs` registers the modules and starts the engine:

```csharp
using SoulMate;
using SoulMate.Modules;
using Silk.NET.Windowing;
using MyGameNamespace;

ModuleManager.UseDefaults();
EngineCore.Run(new MyGame(), WindowOptions.Default with
{
    Size = new(800, 600),
    Title = "My game",
    WindowBorder = WindowBorder.Fixed
});
```

`game/MyGame.cs` is your game:

```csharp
using Silk.NET.Windowing;
using SoulMate;

namespace MyGameNamespace;

public sealed class MyGame : GameLogic
{
    public override void Start()
    {
        WindowManager.GameWindow!.Center();
    }

    public override void Update() { }

    public override void Terminate() { }
}
```

`WindowOptions` comes from Silk.NET, the library the engine uses for windows, input and OpenGL. `with { ... }` copies
the default options and changes only the fields you list. Other useful fields are `Title` and `WindowBorder`
(`Fixed` stops the player from resizing the window).

## Run it

From the `my-game` folder:

```bash
dotnet run --project game
```

The first build compiles the engine too and takes a while. An empty 800 x 600 window appears in the middle of the screen.

To load a file from `resources` in your code, always build the path from the folder of the built game:

```csharp
var path = Path.Combine(AppContext.BaseDirectory, "resources", "player.png");
```

## Commit

```bash
git add .
git commit -m "Empty SoulMate game"
```

Check with `git status` before committing that `bin/` and `obj/` are not included; the `.gitignore` from
`dotnet new gitignore` takes care of that.

## Troubleshooting

| Problem | Fix |
|---|---|
| `git submodule add` says *Repository not found* | GitHub says this for private repositories you can't access. Make sure you are logged in with the account the team added (on Windows: Credential Manager). |
| `A git directory for 'soulmate-engine-main' is found locally` | You added and removed the submodule before. Run the command again with `--force`. |
| `The project file could not be found` / reference errors | The `ProjectReference` path is wrong. It is relative to your `.csproj`: `..\soulmate-engine-main\soulmate-engine-main.csproj`. |
| `NETSDK1045: The current .NET SDK does not support targeting .NET 11.0` | Install the .NET 11 SDK. |
| `soulmate-engine-main` is an empty folder after cloning | `git submodule update --init` |
| `FileNotFoundException` for a resource | The file isn't in `resources`, the name differs (Windows hides extensions: `player.png.png`), or the `None Update` line is missing. |
