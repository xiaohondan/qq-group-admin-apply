export const config = {
  githubOwner: process.env.GITHUB_OWNER || '',
  githubRepo: process.env.GITHUB_REPO || '',
  githubToken: process.env.GITHUB_TOKEN || '',
  adminPassword: process.env.ADMIN_PASSWORD || '',
  groupName: process.env.GROUP_NAME || '',
  groupNumber: process.env.GROUP_NUMBER || '',
};

export function requireEnv(key: keyof typeof config) {
  const value = config[key];
  if (!value) throw new Error(`缺少环境变量: ${key}`);
  return value;
}
