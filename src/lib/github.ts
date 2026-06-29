import { config } from './config';

const API_BASE = 'https://api.github.com';

function authHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${config.githubToken}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

function ownerRepo() {
  return { owner: config.githubOwner, repo: config.githubRepo };
}

export async function createIssue(title: string, body: string, labels: string[]) {
  const { owner, repo } = ownerRepo();
  const res = await fetch(`${API_BASE}/repos/${owner}/${repo}/issues`, {
    method: 'POST',
    headers: authHeaders(),
    body: JSON.stringify({ title, body, labels }),
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API 错误 ${res.status}: ${text}`);
  }
  return res.json();
}

export async function listIssues(state: 'open' | 'closed' | 'all' = 'all') {
  const { owner, repo } = ownerRepo();
  const res = await fetch(
    `${API_BASE}/repos/${owner}/${repo}/issues?state=${state}&per_page=100`,
    { headers: authHeaders() }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API 错误 ${res.status}: ${text}`);
  }
  return res.json();
}

export async function searchOpenIssuesByQQ(qq: string) {
  const issues = await listIssues('open');
  return issues.filter(
    (issue: any) =>
      issue.title.includes(qq) || (issue.body && issue.body.includes(qq))
  );
}

export async function addComment(issueNumber: number, body: string) {
  const { owner, repo } = ownerRepo();
  const res = await fetch(
    `${API_BASE}/repos/${owner}/${repo}/issues/${issueNumber}/comments`,
    {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify({ body }),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API 错误 ${res.status}: ${text}`);
  }
  return res.json();
}

export async function setLabels(issueNumber: number, labels: string[]) {
  const { owner, repo } = ownerRepo();
  const res = await fetch(
    `${API_BASE}/repos/${owner}/${repo}/issues/${issueNumber}/labels`,
    {
      method: 'PUT',
      headers: authHeaders(),
      body: JSON.stringify({ labels }),
    }
  );
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`GitHub API 错误 ${res.status}: ${text}`);
  }
  return res.json();
}
