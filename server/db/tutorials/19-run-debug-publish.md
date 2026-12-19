---
title: Run, debug and publish your game
summary: Use the VS Code setup that ships with the demos to build, debug and hot-reload, then publish Windows and Linux builds, put them in a GitHub release and link them on this site.
difficulty: intermediate
minutes: 30
author: ardagonuldinc
modules: EngineCore
---
Every official demo repository contains a `.vscode` folder. This tutorial explains what it does, how to debug a
SoulMate game, and how to turn your project into **downloadable Windows and Linux builds** that you can attach to a
game on this site.

## The demos' VS Code setup

Open the repository's root folder in VS Code with the **C# Dev Kit** extension installed. Two files matter.

### `.vscode/tasks.json`: three commands

From the Asteroids demo (the Clicker has the same three, pointing at `clicker/Clicker.csproj`):

| Task | Runs | Use it for |
|---|---|---|
| `build` | `dotnet build asteroids/Asteroids.csproj` | Compiling. The debugger runs it before every start. |
| `publish` | `dotnet publish asteroids/Asteroids.csproj` | Making a release build (see below). |
| `watch` | `dotnet watch run --project asteroids/Asteroids.csproj` | Running with **hot reload**. |

Run any of them from **Terminal → Run Task...**.

### `.vscode/launch.json`: the debugger

```json
{
    "name": ".NET Core Launch (console)",
    "type": "coreclr",
    "request": "launch",
    "preLaunchTask": "build",
    "program": "${workspaceFolder}/asteroids/bin/Debug/net11.0/Asteroids.dll",
    "cwd": "${workspaceFolder}/asteroids",
    "console": "internalConsole"
}
```

- `preLaunchTask: build` compiles first, so you always debug your latest code.
- `program` is the built game. If you rename the project or change the target framework, update this path.
- `cwd` is the folder the game starts in. Games that load files with `AppContext.BaseDirectory` (Clicker, Asteroids)
  don't depend on it. Snake loads from `../../../resources`, which only works from the right folder.

## Debugging

Press **F5**. The game starts with the debugger attached.

- **Breakpoints:** click left of a line number. When the game reaches that line it freezes, and you can hover over
  variables to see their values. Try one in `Update()` on the line that adds points.
- **Conditional breakpoints:** right-click a breakpoint → Edit Breakpoint → condition, for example `points > 1000`.
  Very useful in `Update()`, which runs every frame.
- **Logpoints:** right-click → Add Logpoint, and write `points = {points}`. It prints without stopping the game.
- **The engine's log:** `ScopedLog` and `Logger.Warning` write to the console. Loading problems (a missing file, a
  failing audio device) show up there first.

> While stopped at a breakpoint the window freezes, and the next `dt` will be huge. Expect timers and moving objects to
> jump once when you continue.

## Hot reload

Run the `watch` task (or `dotnet watch run --project asteroids` in a terminal). Now edit a constant, for example
`rotationSpeed` in Asteroids, and save: .NET applies the change to the **running** game.

What works and what doesn't:

| Change | Hot reload? |
|---|---|
| Body of a method (`Update()`, a helper) | Yes |
| A number or string inside a method | Yes |
| `const` values used inside methods | Usually; if not, `dotnet watch` offers to restart |
| New fields, renamed types, changed class structure | No, `dotnet watch` restarts the game |
| Code in `Start()` | Applies, but `Start()` already ran; restart to see it |

This is the fastest way to tune game feel: keep the game running and adjust speeds, friction and costs until it feels right.

## Publishing builds

`dotnet build` makes a **debug** build for your own machine. To give the game to someone else, **publish** a release
build for their operating system:

```bash
# Windows, 64-bit
dotnet publish asteroids -c Release -r win-x64 --self-contained true

# Linux, 64-bit
dotnet publish asteroids -c Release -r linux-x64 --self-contained true
```

| Option | Meaning |
|---|---|
| `-c Release` | Optimized build, without debug extras |
| `-r win-x64` / `-r linux-x64` | The target platform (a *runtime identifier*). You can build both from one machine. |
| `--self-contained true` | Includes .NET itself, so players don't have to install it. Bigger download, nothing to install. |

The output is in `asteroids/bin/Release/net11.0/win-x64/publish/` (and `linux-x64/publish/`). Because of the
`None Update="resources\..."` line in the `.csproj`, the `resources` folder is copied there too.

**Framework-dependent instead?** Leave out `--self-contained true` (or set it to `false`) for a much smaller build that
requires the player to have the .NET 11 runtime installed. For a student project download, self-contained is friendlier.

### Test the build before you share it

1. Copy the `publish` folder somewhere else (or to another computer) and start the game from there.
2. Check that images and sounds load. A `FileNotFoundException` means a file isn't marked for copying in the `.csproj`.
3. On **Linux**, make the game executable first: `chmod +x Asteroids`, then `./Asteroids`. The machine needs working
   OpenGL drivers.
4. On **Windows**, SmartScreen may warn about an unknown publisher. That is normal for unsigned student builds:
   *More info → Run anyway*.

The demos' history shows why step 1 matters: the Asteroids repository's latest commit is a hotfix for Linux. Test every
platform you publish for.

### Zip it

```powershell
# Windows (PowerShell)
Compress-Archive -Path asteroids\bin\Release\net11.0\win-x64\publish\* -DestinationPath Asteroids-win-x64.zip
```

```bash
# Linux / macOS
tar -czf Asteroids-linux-x64.tar.gz -C asteroids/bin/Release/net11.0/linux-x64/publish .
```

## Release on GitHub

A **GitHub Release** is a tagged version of your repository with files attached: the right place for builds.

**On the website:** your repository → **Releases** → **Draft a new release** → create a tag like `v1.0.0` → add a title and
notes → drag in both archives → **Publish release**.

**Or with the GitHub CLI:**

```bash
gh release create v1.0.0 Asteroids-win-x64.zip Asteroids-linux-x64.tar.gz --title "Asteroids 1.0.0" --notes "First playable build"
```

Each attached file gets a permanent download address:

```text
https://github.com/<owner>/<repo>/releases/download/v1.0.0/Asteroids-win-x64.zip
```

Copy it from the release page: right-click the file → *Copy link address*.

## Put it on this site

1. Sign in and open your game's page (or **Submit a game**).
2. Choose **Edit**, and paste the two release links into **Windows build** and **Linux build**.
3. Add the repository link as **Source code on GitHub**, and save.

Downloads go through the site, which counts them for the **Analytics** page, then send the player straight to your
GitHub release file.

> Only engine releases appear on the site's **Changelog** automatically; that page follows the engine repository, not
> your game's repository.

## Before each release

- [ ] The version number in the release tag matches the version on your game's page.
- [ ] Published with `-c Release` for every platform you list.
- [ ] Started the published build from a different folder, on each platform.
- [ ] All `resources` load; the console shows no warnings.
- [ ] Release notes say what changed.
- [ ] Download links on the game page point to the new release.

## Troubleshooting

| Problem | Fix |
|---|---|
| F5 says the program file doesn't exist | The `program` path in `launch.json` doesn't match your project name or target framework. |
| `NETSDK1083: The specified RuntimeIdentifier is not recognized` | Check the spelling: `win-x64`, `linux-x64`. |
| The published game can't find its images | The `None Update="resources\..."` line is missing from the `.csproj`. |
| `Permission denied` on Linux | `chmod +x` the game file. |
| The Linux build starts but shows nothing | Missing or outdated OpenGL drivers on that machine. Try another machine or update the drivers. |
| Players get "You must install .NET" | You published framework-dependent. Add `--self-contained true`. |
| Hot reload says "changes can't be applied" | Structural changes need a restart. `dotnet watch` offers to do it. |
