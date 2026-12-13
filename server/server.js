const env = require('./config/env');
const app = require('./app');
const migrate = require('./db/migrate');
const { startScheduler } = require('./services/changelogSync');

async function start() {
  await migrate(); // creates any missing tables (safe to run on every boot)
  app.listen(env.port, () => console.log(`Soul-Mate API listening on http://localhost:${env.port}`));
  startScheduler();
}

start().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
