import fs from 'node:fs/promises';
import path from 'node:path';

const CONFIG_PATH = path.resolve('profile/config.json');
const OUTPUT_PATH = path.resolve('profile/data/github.json');

const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('No GITHUB_TOKEN found. Skipping fetch (renderer will use sample data).');
  process.exit(0);
}

const config = JSON.parse(await fs.readFile(CONFIG_PATH, 'utf8'));
const username = config.username;

const query = `
query($login: String!) {
  user(login: $login) {
    name
    login
    followers { totalCount }
    repositories(first: 100, ownerAffiliations: OWNER, isFork: false) {
      totalCount
      nodes {
        stargazerCount
        languages(first: 10, orderBy: {field: SIZE, direction: DESC}) {
          edges {
            size
            node {
              name
              color
            }
          }
        }
      }
    }
    contributionsCollection {
      totalCommitContributions
      totalPullRequestContributions
      totalIssueContributions
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
            color
          }
        }
      }
    }
  }
}
`;

async function fetchGitHubData() {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
      'User-Agent': `${username}-profile-cards`,
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });

  if (!res.ok) {
    throw new Error(`GitHub API HTTP error: ${res.status} ${res.statusText}`);
  }

  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL errors: ${JSON.stringify(json.errors)}`);
  }

  const user = json.data.user;
  const cal = user.contributionsCollection.contributionCalendar;

  let totalStars = 0;
  const langTotals = {};
  const langColors = {};

  for (const repo of user.repositories.nodes) {
    totalStars += repo.stargazerCount;
    for (const edge of repo.languages.edges) {
      const { name, color } = edge.node;
      langTotals[name] = (langTotals[name] || 0) + edge.size;
      if (color) langColors[name] = color;
    }
  }

  const totalLangBytes = Object.values(langTotals).reduce((a, b) => a + b, 0);
  const languages = Object.entries(langTotals)
    .map(([name, bytes]) => ({
      name,
      bytes,
      percent: totalLangBytes > 0 ? Math.round((bytes / totalLangBytes) * 100) : 0,
      color: langColors[name] || '#E1141A',
    }))
    .sort((a, b) => b.bytes - a.bytes)
    .slice(0, 6);

  const days = cal.weeks.flatMap((w) => w.contributionDays);
  let longestStreak = 0;
  let longestStart = '';
  let longestEnd = '';
  let tempStreak = 0;
  let tempStart = '';

  for (const d of days) {
    if (d.contributionCount > 0) {
      if (tempStreak === 0) tempStart = d.date;
      tempStreak++;
      if (tempStreak > longestStreak) {
        longestStreak = tempStreak;
        longestStart = tempStart;
        longestEnd = d.date;
      }
    } else {
      tempStreak = 0;
    }
  }

  let currentStreak = 0;
  let currentStart = '';
  let currentEnd = '';
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d.contributionCount > 0) {
      if (currentStreak === 0) currentEnd = d.date;
      currentStart = d.date;
      currentStreak++;
    } else if (i === days.length - 1) {
      continue;
    } else {
      break;
    }
  }

  const output = {
    fetchedAt: new Date().toISOString(),
    username: user.login,
    followers: user.followers.totalCount,
    stats: {
      commits: user.contributionsCollection.totalCommitContributions,
      prs: user.contributionsCollection.totalPullRequestContributions,
      issues: user.contributionsCollection.totalIssueContributions,
      stars: totalStars,
      repos: user.repositories.totalCount,
    },
    calendar: cal,
    streaks: {
      total: cal.totalContributions,
      longest: { count: longestStreak, start: longestStart, end: longestEnd },
      current: { count: currentStreak, start: currentStart, end: currentEnd },
    },
    languages,
  };

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`Saved GitHub data for ${username} to ${OUTPUT_PATH}`);
}

fetchGitHubData().catch((err) => {
  console.error(err);
  process.exit(1);
});
