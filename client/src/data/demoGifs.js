// Gameplay GIFs for the official demos. Files live in client/public/demos.
// To swap in a real GIF, overwrite the file with the same name (any size works, the frame letterboxes it).
// To add a game, add one entry here: the key is the game title in lower case.
const GIFS = {
  asteroids: '/demos/asteroids.gif',
  'rocket game': '/demos/asteroids.gif', // the seeded title for the asteroids demo
  'clicker game': '/demos/clicker.gif',
  snake: '/demos/snake.gif',
  'ordinary life': '/demos/ordinary-life.gif'
};

export function gifForGame(game) {
  if (!game?.isOfficial) return null;
  return GIFS[game.title.trim().toLowerCase()] ?? null;
}
