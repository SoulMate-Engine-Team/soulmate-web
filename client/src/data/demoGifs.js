// Gameplay GIFs for the official demos. Files live in client/public/demos.
// To add a game, add one entry here: the key is the game title in lower case.
const GIFS = {
  asteroids: '/demos/asteroids.gif',
  'rocket game': '/demos/asteroids.gif', // the seeded title for the asteroids demo
  'clicker game': '/demos/clicker-game.gif',
  snake: '/demos/snake.gif',
  'ordinary life': '/demos/ordinary-life.gif',
  'nimecraft': '/demos/nimecraft.gif'
};

export function gifForGame(game) {
  if (!game?.isOfficial) return null;
  return GIFS[game.title.trim().toLowerCase()] ?? null;
}
