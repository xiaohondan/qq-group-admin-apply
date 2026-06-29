# QQ 群入群申请智能审核工具

通过 **GitHub Issues** 做数据存储，通过 **GitHub Actions** 做智能审核，通过 **Next.js 网页** 提供申请表单和管理员面板。QQ 端保持人工操作，规避全自动化带来的风险。

## 主要功能

1. **申请端**：简洁的网页表单，收集 QQ 号、申请理由、入群来源、群规同意。
2. **智能审核**：提交后自动在 GitHub 仓库创建 Issue；GitHub Actions 自动运行审核脚本，给出：
   - `invalid`：格式错误
   - `duplicate`：重复申请
   - `rejected`：命中敏感词
   - `auto-approved`：初审通过，建议管理员在 QQ 端加群
   - `manual-review`：需要人工复核
3. **管理面板**：`/admin` 页面供管理员登录，查看所有申请、按状态筛选、复制 QQ 号、标记已通过/已拒绝/已完成。
4. **QQ 人工兜底**：审核系统不直接操作 QQ，只生成待办清单。管理员在 QQ 群里手动完成加群后，再点击“QQ 操作完成”。

## 项目结构

```text
qq-group-apply/
├── .github/
│   ├── ISSUE_TEMPLATE/join-request.yml   # GitHub Issue 申请表单
│   ├── scripts/review.js                  # 智能审核脚本
│   └── workflows/review.yml               # 触发审核的 GitHub Actions
├── src/
│   ├── app/
│   │   ├── page.tsx                       # 申请页面
│   │   ├── admin/page.tsx                 # 管理员面板
│   │   └── api/                           # Next.js API 路由
│   │       ├── apply/route.ts             # 提交申请
│   │       ├── applications/route.ts      # 获取申请列表
│   │       └── review/route.ts            # 管理员修改状态
│   └── lib/
│       ├── rules.json                     # 审核规则配置
│       ├── github.ts                      # GitHub API 封装
│       ├── apply.ts                       # 表单校验逻辑
│       └── config.ts                      # 环境变量读取
├── .env.example
└── README.md
```

## 快速开始

### 1. 创建 GitHub 仓库

1. 在 GitHub 上新建一个 **私有仓库**（例如 `qq-group-apply`）。
2. 建议把仓库设为私有，因为 Issue 里会包含 QQ 号等个人信息。

### 2. 配置 GitHub Token

前往 **GitHub Settings → Developer settings → Personal access tokens → Tokens (classic)**，生成一个 token，勾选：

- 私有仓库：`repo`
- 公共仓库：`public_repo`

把 token 保存好，稍后填入 `.env.local` 的 `GITHUB_TOKEN`。

### 3. 安装依赖

```bash
npm install
```

### 4. 填写环境变量

复制 `.env.example` 为 `.env.local`，并填入真实值：

```env
GITHUB_OWNER=your-github-username
GITHUB_REPO=qq-group-apply
GITHUB_TOKEN=ghp_xxx
ADMIN_PASSWORD=your-admin-password
GROUP_NAME=你的群名称
GROUP_NUMBER=123456789
```

### 5. 本地运行

```bash
npm run dev
```

打开 `http://localhost:3000` 即可看到申请表单，`http://localhost:3000/admin` 进入管理员面板。

### 6. 启用 GitHub Actions 审核

把代码 push 到 GitHub 仓库后，Actions 会自动启用。当有新的 Issue 被创建时，工作流会自动运行审核脚本。

## 环境变量说明

| 变量名 | 说明 | 必填 |
| --- | --- | --- |
| `GITHUB_OWNER` | GitHub 用户名或组织名 | 是 |
| `GITHUB_REPO` | 存放申请的仓库名 | 是 |
| `GITHUB_TOKEN` | GitHub Personal Access Token | 是 |
| `ADMIN_PASSWORD` | 管理员面板登录密码 | 是 |
| `GROUP_NAME` | QQ 群名称，用于评论提示 | 否 |
| `GROUP_NUMBER` | QQ 群号，用于“已通过”评论 | 否 |

## 智能审核规则

审核规则集中存放在 `src/lib/rules.json`，可修改后重新部署：

| 规则 | 说明 |
| --- | --- |
| `qq` | 必须是 5-11 位数字 |
| `reason` | 申请理由达到阈值自动通过；过短则转人工复核 |
| `source` | 不能为空 |
| `bannedKeywords` | 命中敏感词自动拒绝 |
| `statusLabels` | 各状态对应的 GitHub Label |

> 提示：首次使用前，建议在 GitHub 仓库里预先创建以下标签：`pending-review`、`auto-approved`、`manual-review`、`invalid`、`rejected`、`duplicate`、`approved`、`done`。

## 管理员面板使用

1. 打开 `/admin`。
2. 输入环境变量 `ADMIN_PASSWORD` 中设置的密码。
3. 在列表中查看申请状态：
   - 点击 **复制 QQ**：把 QQ 号复制到剪贴板，方便在 QQ 群里搜索。
   - 点击 **已通过**：系统会自动在 Issue 下评论“已通过，请申请人加群”。
   - 在 QQ 群里手动同意后，点击 **QQ 操作完成**。
   - 如发现问题，可点击 **转人工** 或 **拒绝**。

## 部署到 Vercel（推荐）

1. 把项目 push 到 GitHub。
2. 在 [Vercel](https://vercel.com) 导入该项目。
3. 在 Vercel 项目设置 → Environment Variables 中填入 `.env.local` 里的所有变量。
4. 重新部署。

> **安全提示**：`GITHUB_TOKEN` 和 `ADMIN_PASSWORD` 务必作为环境变量保密，不要提交到仓库。

## 安全与隐私建议

- 存放申请的 GitHub 仓库建议设为 **私有**。
- 定期清理已完成的 Issue，避免长期保留敏感信息。
- 如需更严格的权限控制，可以把 `admin` 页面接入 NextAuth、Clerk 等认证方案，替换简单密码。
- QQ 端始终保持人工操作，避免违反 QQ 平台规则。

## 自定义扩展

- 修改 `src/lib/rules.json` 增加更多字段或审核规则。
- 修改 `.github/ISSUE_TEMPLATE/join-request.yml` 调整 GitHub Issue 表单。
- 在 `.github/scripts/review.js` 中加入更复杂的逻辑，例如检查 GitHub 账号注册时间、调用外部风控 API 等。

## 许可证

MIT
