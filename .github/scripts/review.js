const fs = require('fs');

const API_BASE = 'https://api.github.com';
const rules = JSON.parse(fs.readFileSync('./src/lib/rules.json', 'utf8'));
const { GITHUB_TOKEN, ISSUE_NUMBER, REPO_OWNER, REPO_NAME } = process.env;

function authHeaders() {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${GITHUB_TOKEN}`,
    'X-GitHub-Api-Version': '2022-11-28',
    'Content-Type': 'application/json',
  };
}

async function api(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      ...authHeaders(),
      ...(options.headers || {}),
    },
  });
  const text = await res.text();
  if (!res.ok) {
    throw new Error(`GitHub API 错误 ${res.status}: ${text}`);
  }
  return text ? JSON.parse(text) : undefined;
}

async function getIssue() {
  return api(`/repos/${REPO_OWNER}/${REPO_NAME}/issues/${ISSUE_NUMBER}`);
}

async function setLabels(labels) {
  return api(`/repos/${REPO_OWNER}/${REPO_NAME}/issues/${ISSUE_NUMBER}/labels`, {
    method: 'PUT',
    body: JSON.stringify({ labels }),
  });
}

async function addComment(body) {
  return api(`/repos/${REPO_OWNER}/${REPO_NAME}/issues/${ISSUE_NUMBER}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body }),
  });
}

async function findDuplicate(qq) {
  const issues = await api(
    `/repos/${REPO_OWNER}/${REPO_NAME}/issues?state=open&per_page=100`
  );
  return issues.filter(
    (issue) =>
      issue.number !== Number(ISSUE_NUMBER) &&
      (issue.title.includes(qq) || (issue.body && issue.body.includes(qq)))
  );
}

function parseIssueBody(body) {
  const data = {};
  const marker = body.match(
    /<!--AUTO-REVIEW-DATA-->([\s\S]*?)<!--\/AUTO-REVIEW-DATA-->/
  );
  if (marker) {
    marker[1].split('\n').forEach((line) => {
      const m = line.match(/^([^:]+):\s*(.+)$/);
      if (m) data[m[1].trim()] = m[2].trim();
    });
  } else {
    const qqMatch = body.match(/### QQ 号\s*\n\s*([^\n]+)/);
    const reasonMatch = body.match(/### 申请理由\s*\n\s*([^\n]+)/);
    const sourceMatch = body.match(/### 入群来源[^\n]*\n\s*([^\n]+)/);
    const agreementMatch = body.match(/- \[x\].*同意/);
    if (qqMatch) data['QQ'] = qqMatch[1].trim();
    if (reasonMatch) data['申请理由'] = reasonMatch[1].trim();
    if (sourceMatch) data['入群来源'] = sourceMatch[1].trim();
    data['已读群规'] = agreementMatch ? '是' : '否';
  }
  return data;
}

function validate(data) {
  const errors = [];
  const qq = (data['QQ'] || data['qq'] || '').replace(/\s/g, '');
  if (!/^\d+$/.test(qq)) errors.push('QQ 号必须是数字');
  if (qq.length < rules.qq.minLength || qq.length > rules.qq.maxLength) {
    errors.push(
      `QQ 号长度应在 ${rules.qq.minLength}-${rules.qq.maxLength} 位`
    );
  }

  const reason = (data['申请理由'] || data['reason'] || '').trim();
  if (!reason) {
    errors.push('请填写申请理由');
  }

  const source = (data['入群来源'] || data['source'] || '').trim();
  if (!source) errors.push('请填写入群来源');

  const agreement = (data['已读群规'] || '').toString().toLowerCase();
  if (
    agreement !== '是' &&
    agreement !== 'true' &&
    agreement !== 'yes' &&
    !data['agreement']
  ) {
    errors.push('未同意群规');
  }

  return { qq, reason, source, errors };
}

function containsBannedKeyword(text) {
  const lower = text.toLowerCase();
  return rules.bannedKeywords.filter((k) => lower.includes(k.toLowerCase()));
}

async function main() {
  const issue = await getIssue();
  const data = parseIssueBody(issue.body || '');
  const { qq, reason, source, errors } = validate(data);
  const fullText = `${qq} ${reason} ${source}`;
  const banned = containsBannedKeyword(fullText);

  if (errors.length > 0) {
    await setLabels([rules.statusLabels.invalid]);
    await addComment(
      `🤖 智能审核结果：格式校验未通过\n\n问题：\n${errors
        .map((e) => `- ${e}`)
        .join('\n')}\n\n请修改后重新提交。`
    );
    return;
  }

  const duplicate = await findDuplicate(qq);
  if (duplicate.length > 0) {
    await setLabels([rules.statusLabels.duplicate]);
    await addComment(
      `🤖 智能审核结果：检测到重复申请（#${duplicate[0].number}），请勿重复提交。`
    );
    return;
  }

  if (banned.length > 0) {
    await setLabels([rules.statusLabels.rejected]);
    await addComment(
      `🤖 智能审核结果：包含敏感词（${banned.join('、')}），已自动拒绝。`
    );
    return;
  }

  if (reason.length >= rules.reason.minLength) {
    await setLabels([rules.statusLabels.autoApproved]);
    await addComment(
      '🤖 智能审核结果：通过初步校验，建议通过。请管理员在审核面板确认并在 QQ 端完成加群。'
    );
  } else {
    await setLabels([rules.statusLabels.manualReview]);
    await addComment(
      '🤖 智能审核结果：申请理由较短，建议人工复核。'
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
