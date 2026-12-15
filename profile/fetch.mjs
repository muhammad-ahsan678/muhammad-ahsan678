import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const config = JSON.parse(await readFile(resolve(root, 'profile/config.json'), 'utf8'));
const token = process.env.GITHUB_TOKEN;

if (!token) {
  console.log('GITHUB_TOKEN is not set; skipping GitHub data fetch.');
  process.exit(0);
}

const endpoint = 'https://api.github.com/graphql';
const query = `
  query ProfileData(
    $login: String!,
    $from: DateTime!,
    $to: DateTime!,
    $after: String,
    $commitSearch: String!,
    $issueSearch: String!,
    $pullRequestSearch: String!
  ) {
    user(login: $login) {
      login
      name
      avatarUrl
      url
      followers { totalCount }
      repositories(
        first: 100
        after: $after
        ownerAffiliations: OWNER
        privacy: PUBLIC
        orderBy: { field: UPDATED_AT, direction: DESC }
      ) {
        totalCount
        pageInfo { hasNextPage endCursor }
        nodes {
          stargazerCount
          languages(first: 20) {
            totalSize
            edges { size node { name color } }
          }
        }
      }
      contributionsCollection(from: $from, to: $to) {
        totalCommitContributions
        totalIssueContributions
        totalPullRequestContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays { date contributionCount }
          }
        }
      }
    }
    commitSearch: search(query: $commitSearch, type: COMMIT, first: 1) { commitCount }
    issueSearch: search(query: $issueSearch, type: ISSUE, first: 1) { issueCount }
    pullRequestSearch: search(query: $pullRequestSearch, type: ISSUE, first: 1) { issueCount }
  }
`;

async function graphql(variables) {
  const response = await fetch(endpoint, {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'profile-cards-generator'
    },
    body: JSON.stringify({ query, variables })
  });

  if (!response.ok) {
    throw new Error(`GitHub GraphQL request failed (${response.status}): ${await response.text()}`);
  }

  const payload = await response.json();
  if (payload.errors?.length) {
    throw new Error(`GitHub GraphQL error: ${payload.errors.map((error) => error.message).join('; ')}`);
  }
  return payload.data;
}

const to = new Date();
const from = new Date(to.getTime() - 364 * 24 * 60 * 60 * 1000);
const variables = {
  login: config.username,
  from: from.toISOString(),
  to: to.toISOString(),
  after: null,
  commitSearch: `author:${config.username}`,
  issueSearch: `author:${config.username} is:issue`,
  pullRequestSearch: `author:${config.username} is:pr`
};

const languageTotals = new Map();
let firstPage;
let pageInfo;
let totalRepositories = 0;
let stars = 0;
let searchCounts;

do {
  const data = await graphql(variables);
  const user = data.user;
  if (!user) {
    throw new Error(`GitHub user "${config.username}" was not found.`);
  }

  if (!firstPage) {
    firstPage = user;
    searchCounts = {
      commits: data.commitSearch.commitCount,
      issues: data.issueSearch.issueCount,
      pullRequests: data.pullRequestSearch.issueCount
    };
  }
  totalRepositories = user.repositories.totalCount;

  for (const repository of user.repositories.nodes) {
    stars += repository.stargazerCount;
    for (const { size, node } of repository.languages.edges) {
      const current = languageTotals.get(node.name) ?? { name: node.name, color: node.color, size: 0 };
      current.size += size;
      if (!current.color && node.color) current.color = node.color;
      languageTotals.set(node.name, current);
    }
  }

  pageInfo = user.repositories.pageInfo;
  variables.after = pageInfo.hasNextPage ? pageInfo.endCursor : null;
} while (pageInfo.hasNextPage);

const contributions = firstPage.contributionsCollection;
const github = {
  fetchedAt: new Date().toISOString(),
  username: firstPage.login,
  name: firstPage.name,
  avatarUrl: firstPage.avatarUrl,
  profileUrl: firstPage.url,
  window: { from: from.toISOString().slice(0, 10), to: to.toISOString().slice(0, 10) },
  stats: {
    commits: searchCounts.commits,
    issues: searchCounts.issues,
    pullRequests: searchCounts.pullRequests,
    stars,
    repositories: totalRepositories,
    followers: firstPage.followers.totalCount
  },
  contributionStats: {
    commits: contributions.totalCommitContributions,
    issues: contributions.totalIssueContributions,
    pullRequests: contributions.totalPullRequestContributions,
    total: contributions.contributionCalendar.totalContributions
  },
  calendar: contributions.contributionCalendar.weeks.flatMap((week) => week.contributionDays),
  languages: [...languageTotals.values()].sort((a, b) => b.size - a.size)
};

const output = resolve(root, 'profile/data/github.json');
await mkdir(dirname(output), { recursive: true });
await writeFile(output, `${JSON.stringify(github, null, 2)}\n`);
console.log(`Saved public GitHub data to ${output}`);
