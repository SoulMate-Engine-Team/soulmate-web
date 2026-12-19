---
title: Balance an idle game
summary: Read the Clicker's economy as maths, simulate a player in a small C# program, and tune costs and timers until the game takes as long as you want. Includes the numbers for the current demo.
difficulty: intermediate
minutes: 30
author: berksonmezates
modules: EngineCore
---
The Clicker's whole economy is six constants at the top of `Clicker.cs`: `BaseUpgradeCost`, `UpgradeCostGrowth`,
`PointsPerUpgrade`, `AutoBaseCost`, `AutoMaxLevel` and `AutoIntervals`. Changing them changes how long the game
lasts and which choices are worth making. This tutorial shows how to reason about those numbers and how to **test a
balance in seconds** instead of playing for ten minutes after every change.

## The rules as formulas

From the demo's code:

| Quantity | Code | Values |
|---|---|---|
| Points per click | `1 + upgradeLevel * (upgradeLevel + 1) / 2 * PointsPerUpgrade` | 1, 2, 4, 7, 11, 16, 22, 29, 37, 46, 56, 67, ... |
| Upgrade cost | `round(10 * 1.5 ^ upgradeLevel)` | 10, 15, 22, 34, 51, 76, 114, 171, 256, 384, 577, 865, ... |
| Auto clicker cost | `100 << autoLevel` (doubles) | 100, 200, 400, 800, 1600 |
| Auto click interval | `AutoIntervals[autoLevel - 1]` seconds | 3, 2, 1, 0.5, 0.2 |

Three details matter for balance:

- **The auto clicker gives `ClickPower` points**, the same as a manual click. Upgrades make the robot stronger too.
- **Power grows with the square of the level, costs grow exponentially.** Upgrade number n adds `n * PointsPerUpgrade`
  (+1, then +2, then +3, ...), so the power is a *triangular number*. The cost of each upgrade is 50% more than the
  last. Early on the power wins and upgrades pay for themselves in seconds; later the exponential cost wins and the
  game slows down. *Where* that happens is what you tune.
- **The intervals are a list, not a formula.** You can shape the curve freely. In the demo each level is about twice
  as fast as the one before, and the last level clicks 5 times per second, as fast as a very fast human.

> `Math.Round` in C# rounds halves to the nearest even number by default, which is why 22.5 becomes 22.

## Income and payback time

The most useful number in idle-game design is the **payback time**: how many seconds of extra income it takes to earn
back what you spent.

```text
income per second = (clicks per second + auto clicks per second) x ClickPower

upgrade payback   = upgrade cost / ((clicks per second + auto clicks per second) x power gained)
auto payback      = auto cost / (ClickPower x extra auto clicks per second)
```

The power gained by upgrade number n is `n * PointsPerUpgrade`, so the 11th upgrade adds 11.

Example: a player who clicks 4 times per second has bought 10 upgrades (ClickPower 56), has no auto clicker yet, and
has 577 points.

| Purchase | Cost | Extra points per second | Payback |
|---|---|---|---|
| Upgrade 11 | 577 | +44 (11 more points on each of 4 clicks) | about 13 s |
| Auto clicker 1 | 100 | 56 every 3 s = +18.7 | about 5 s |

Both purchases pay for themselves in seconds, for any kind of player. That is why the demo is short (see the next
section). **When every payback time is under a minute there is no real decision, because buying everything is always
right.** A balanced game lets the payback time grow as the game goes on, so the player has to choose and wait.

## Simulate instead of playing

Playing the whole game after each change is slow and different every time. A **simulation** plays it in a fraction of a
second with a fixed, made-up player. It doesn't need the engine at all; it's a normal console program.

```bash
dotnet new console -o BalanceSim
```

`BalanceSim/Program.cs`:

```csharp
// Plays the Clicker's economy with a simple player and prints when each auto clicker level is bought.
const double clicksPerSecond = 4;          // how fast our imaginary player clicks
const long baseUpgradeCost = 10;
const double upgradeCostGrowth = 1.5;
const int pointsPerUpgrade = 1;
const long autoBaseCost = 100;
double[] autoIntervals = [3, 2, 1, 0.5, 0.2];
const double dt = 0.01;                    // simulate in steps of 10 ms

int autoMaxLevel = autoIntervals.Length;
long points = 0;
int upgradeLevel = 0;
int autoLevel = 0;
double time = 0;
double clickProgress = 0;
double autoTimer = 0;

long ClickPower() => 1 + upgradeLevel * (upgradeLevel + 1) / 2 * pointsPerUpgrade;
long UpgradeCost() => (long)Math.Round(baseUpgradeCost * Math.Pow(upgradeCostGrowth, upgradeLevel));
long AutoCost() => autoBaseCost << autoLevel;
double AutoInterval() => autoIntervals[Math.Clamp(autoLevel - 1, 0, autoIntervals.Length - 1)];

while (autoLevel < autoMaxLevel && time < 3600)
{
    time += dt;

    // the player clicks
    clickProgress += clicksPerSecond * dt;
    while (clickProgress >= 1)
    {
        clickProgress -= 1;
        points += ClickPower();
    }

    // the robot clicks
    if (autoLevel > 0)
    {
        autoTimer += dt;
        if (autoTimer >= AutoInterval())
        {
            autoTimer %= AutoInterval();
            points += ClickPower();
        }
    }

    // the player's strategy: buy whatever is affordable, cheapest first
    bool canUpgrade = points >= UpgradeCost();
    bool canAuto = autoLevel < autoMaxLevel && points >= AutoCost();

    if (canAuto && (!canUpgrade || AutoCost() < UpgradeCost()))
    {
        points -= AutoCost();
        autoLevel++;
        autoTimer = 0;
        Console.WriteLine($"{time,6:0.0} s   auto clicker level {autoLevel}   (upgrades bought: {upgradeLevel})");
    }
    else if (canUpgrade)
    {
        points -= UpgradeCost();
        upgradeLevel++;
    }
}
```

Run it with `dotnet run --project BalanceSim`. With the demo's numbers it prints roughly:

```text
  10.7 s   auto clicker level 1   (upgrades bought: 6)
  14.7 s   auto clicker level 2   (upgrades bought: 8)
  20.0 s   auto clicker level 3   (upgrades bought: 10)
  24.5 s   auto clicker level 4   (upgrades bought: 11)
  32.5 s   auto clicker level 5   (upgrades bought: 13)
```

So a player clicking 4 times per second finishes the auto clicker in about **30 seconds**. That is a good length for a
demo you finish while learning, and much too short for a game you would ship. The rest of this page is about changing it.

The constants are copied from `Clicker.cs`. Better still, move them into a shared class both projects use, so the
simulation can never drift from the game.

## What each knob does

Results from the simulation (time to the 5th auto clicker):

| Change | Time to max auto clicker |
|---|---|
| Player clicks 2 per second | about 58 s |
| **Player clicks 4 per second (demo)** | **about 32 s** |
| Player clicks 8 per second | about 17.5 s |
| Upgrade growth 1.3 instead of 1.5 | about 23 s |
| Upgrade growth 1.8 instead of 1.5 | about 45 s |
| Auto base cost 50 instead of 100 | about 24 s |
| Auto base cost 400 instead of 100 | about 63 s |
| Auto base cost 1000 instead of 100 | about 2 min |

What this tells you:

- **The auto clicker's base cost is the main length knob, but not a proportional one.** Ten times the base cost makes
  the game about 3.6 times longer, not 10 times, because while the player saves up, they keep buying upgrades and get
  richer.
- **Click speed matters a lot.** A casual clicker takes more than three times as long as a fast one. Test with more
  than one player speed, and decide who you balance for.
- **Upgrade growth is a fine-tuning knob.** It changes how often the player gets to buy something, which is about feel
  (small rewards often) more than length.

## Make it last ten minutes

To stretch the game for a player who clicks 4 times per second to about ten minutes, change two constants in
`Clicker.cs` **and** in the simulation:

```csharp
private const long AutoBaseCost = 5000;
private const double UpgradeCostGrowth = 1.8;
```

The simulation prints:

```text
  76.5 s   auto clicker level 1   (upgrades bought: 11)
 127.8 s   auto clicker level 2   (upgrades bought: 12)
 208.7 s   auto clicker level 3   (upgrades bought: 13)
 391.0 s   auto clicker level 4   (upgrades bought: 15)
 581.5 s   auto clicker level 5   (upgrades bought: 16)
```

That is 9.7 minutes. How other players do with the same numbers:

| Player | Time to max auto clicker |
|---|---|
| Clicks 2 per second | about 16.4 min |
| Clicks 3 per second | about 12.1 min |
| Clicks 4 per second | about 9.7 min |
| Clicks 8 per second | about 5.4 min |

Look at the gaps between levels: 77 s, 51 s, 81 s, 182 s and 190 s. The last two levels take longer together (373 s)
than the first three (209 s).

## A balancing routine

1. **Pick a target.** For example "a casual player (3 clicks per second) maxes the auto clicker in 10 minutes".
2. **Change one constant at a time** in the simulation, run, compare with the target.
3. **Look at the gaps.** In the output above, the waits for levels 4 and 5 are much longer than the others. If that
   feels like a wall, make the auto cost grow more slowly. The cost is `AutoBaseCost << autoLevel`, which always
   doubles, so use a formula such as `AutoBaseCost * (long)Math.Pow(1.7, autoLevel)` in the game and the simulation.
4. **Copy the winning numbers into `Clicker.cs`** and play once to check the feel.
5. **Write the numbers down** with the reason. Future you will want to know why it's 5000 and not 4000.

## Challenges

1. Change the simulation's strategy to "always save for the auto clicker". Is it faster or slower than "cheapest first"?
2. Print the total points earned per minute and plot them in a spreadsheet. Where does the curve flatten?
3. Add a third purchasable item to the simulation before adding it to the game, and balance it there first.
4. Run the simulation for 1, 2, 3, 4, 6 and 8 clicks per second in a loop and print one line per speed.
5. Change `autoIntervals` to a straight line, `[5, 4, 3, 2, 1]`, and compare the result with the curve `[3, 2, 1, 0.5, 0.2]`.
   Which one feels better to wait for?
