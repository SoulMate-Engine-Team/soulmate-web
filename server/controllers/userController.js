const User = require('../models/userModel');
const Game = require('../models/gameModel');
const Tutorial = require('../models/tutorialModel');
const { notFound } = require('../utils/httpError');

// GET /api/users/:username — public developer profile with their games and tutorials
exports.getProfile = async (req, res) => {
  const user = await User.findByUsername(req.params.username);
  if (!user) throw notFound('Developer');

  const viewer = req.user;
  const isSelf = viewer && viewer.id === user.id;
  const canSeeHidden = isSelf || viewer?.role === 'admin';

  const [games, tutorials] = await Promise.all([
    Game.list({
      authorId: user.id,
      statuses: canSeeHidden ? ['pending', 'approved', 'featured', 'rejected'] : Game.PUBLIC_STATUSES,
      sort: 'newest',
      viewerId: viewer?.id
    }),
    Tutorial.list({ authorId: user.id, sort: 'newest', viewerId: viewer?.id })
  ]);

  const publicGames = games.filter((g) => Game.PUBLIC_STATUSES.includes(g.status));
  const { email, ...publicUser } = user; // email is only shown to the owner
  res.json({
    user: isSelf ? user : publicUser,
    games,
    tutorials,
    stats: {
      games: publicGames.length,
      tutorials: tutorials.length,
      downloads: publicGames.reduce((s, g) => s + g.downloadCount, 0),
      tutorialViews: tutorials.reduce((s, t) => s + t.viewCount, 0)
    }
  });
};

// PUT /api/users/me
exports.updateMe = async (req, res) => {
  const user = await User.updateProfile(req.user.id, req.valid.body);
  res.json({ user });
};

// GET /api/users/me/library — bookmarks, favourites and completed tutorials
exports.getLibrary = async (req, res) => {
  const [favorites, bookmarks, completed] = await Promise.all([
    Game.favoritesOf(req.user.id),
    Tutorial.bookmarksOf(req.user.id),
    Tutorial.completedBy(req.user.id)
  ]);
  res.json({ favorites, bookmarks, completed });
};
