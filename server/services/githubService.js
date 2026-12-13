// Reads releases or commits of the engine repository from the GitHub REST API
// and turns them into changelog entries. Uses Node's built-in fetch.
const env = require('../config/env');

function headers() {
  const h = { Accept: 'application/vnd.github+json', 'User-Agent': 'soulmate-portal' };
  if (env.github.token) h.Authorization = `Bearer ${env.github.token}`;
  return h;
}

async function getJson(path) {
  const res = await fetch(`${env.github.apiUrl}${path}`, { headers: headers() });
  if (res.status === 404) throw new Error(`GitHub repository "${env.github.repo}" was not found (private repos need GITHUB_TOKEN)`);
  if (res.status === 403 || res.status === 429) throw new Error('GitHub rate limit reached. Add GITHUB_TOKEN or try again later.');
  if (!res.ok) throw new Error(`GitHub responded with ${res.status}`);
  return res.json();
}

const releaseToEntry = (r) => ({
  externalId: `release:${r.id}`,
  source: 'github-release',
  version: r.tag_name,
  title: r.name || r.tag_name,
  body: r.body || '',
  releaseDate: (r.published_at || r.created_at).slice(0, 10),
  url: r.html_url
});

const commitToEntry = (c) => {
  const [firstLine, ...rest] = c.commit.message.split('\n');
  return {
    externalId: `commit:${c.sha}`,
    source: 'github-commit',
    version: c.sha.slice(0, 7),
    title: firstLine.slice(0, 200),
    body: rest.join('\n').trim(),
    releaseDate: c.commit.author.date.slice(0, 10),
    url: c.html_url
  };
};

async function fetchEntries() {
  if (!env.github.repo) throw new Error('GITHUB_REPO is not set on the server (expected "owner/name")');
  const repo = env.github.repo;

  if (env.github.mode !== 'commits') {
    const releases = await getJson(`/repos/${repo}/releases?per_page=30`);
    const published = releases.filter((r) => !r.draft);
    if (published.length || env.github.mode === 'releases') return published.map(releaseToEntry);
  }
  const commits = await getJson(`/repos/${repo}/commits?per_page=20`);
  // Merge commits add noise to a changelog
  return commits.filter((c) => !c.commit.message.startsWith('Merge ')).map(commitToEntry);
}

module.exports = { fetchEntries };
