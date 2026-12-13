// Builds the Express app. server.js starts it; tests import it directly.
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const env = require('./config/env');
const { attachUser } = require('./middleware/auth');
const { notFoundHandler, errorHandler } = require('./middleware/errorHandler');

const app = express();

app.set('trust proxy', 1); // Render/Railway sit behind a proxy; needed for rate limiting by IP
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } })); // allow the frontend to load /api/images
app.use(
  cors({
    origin(origin, cb) {
      // Allow tools without an Origin header (curl, GitHub webhooks) and the configured frontends
      if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
      cb(null, false);
    }
  })
);
// Keep the raw body so the GitHub webhook signature can be verified
app.use(express.json({ limit: '1mb', verify: (req, res, buf) => { req.rawBody = buf; } }));
if (process.env.NODE_ENV !== 'test') app.use(morgan(env.isProduction ? 'combined' : 'dev'));
app.use(attachUser);

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date().toISOString() }));
app.use('/api/auth', require('./routes/authRoutes'));
app.use('/api/users', require('./routes/userRoutes'));
app.use('/api/games', require('./routes/gameRoutes'));
app.use('/api/reviews', require('./routes/reviewRoutes'));
app.use('/api/tutorials', require('./routes/tutorialRoutes'));
app.use('/api/comments', require('./routes/commentRoutes'));
app.use('/api/changelog', require('./routes/changelogRoutes'));
app.use('/api/analytics', require('./routes/analyticsRoutes'));
app.use('/api/admin', require('./routes/adminRoutes'));
app.use('/api', require('./routes/miscRoutes'));

app.use(notFoundHandler);
app.use(errorHandler);

module.exports = app;
