'use client';

import { useState } from 'react';
import rules from '@/lib/rules.json';

type Issue = {
  number: number;
  title: string;
  body: string;
  labels: { name: string }[];
  state: string;
  created_at: string;
  html_url: string;
  comments: number;
};

function statusFromLabels(labels: string[]): string {
  const names = labels;
  const allStatuses = [
    rules.statusLabels.done,
    rules.statusLabels.approved,
    rules.statusLabels.rejected,
    rules.statusLabels.manualReview,
    rules.statusLabels.autoApproved,
    rules.statusLabels.invalid,
    rules.statusLabels.duplicate,
    rules.statusLabels.pending,
  ];
  for (const s of allStatuses) {
    if (names.includes(s)) return s;
  }
  return 'unknown';
}

const STATUS_TEXT: Record<string, string> = {
  'pending-review': '待审核',
  'auto-approved': '智能通过',
  'manual-review': '需人工',
  invalid: '格式无效',
  rejected: '已拒绝',
  duplicate: '重复申请',
  approved: '已通过',
  done: '已完成',
  unknown: '未知',
};

const STATUS_COLOR: Record<string, string> = {
  'pending-review': 'bg-gray-100 text-gray-800',
  'auto-approved': 'bg-green-100 text-green-800',
  'manual-review': 'bg-yellow-100 text-yellow-800',
  invalid: 'bg-red-100 text-red-800',
  rejected: 'bg-red-100 text-red-800',
  duplicate: 'bg-orange-100 text-orange-800',
  approved: 'bg-blue-100 text-blue-800',
  done: 'bg-purple-100 text-purple-800',
  unknown: 'bg-gray-100 text-gray-600',
};

export default function AdminPage() {
  const [password, setPassword] = useState('');
  const [loggedIn, setLoggedIn] = useState(false);
  const [issues, setIssues] = useState<Issue[]>([]);
  const [filter, setFilter] = useState('all');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const fetchIssues = async (pwd: string) => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/applications', {
        headers: { 'x-admin-password': pwd },
      });
      const data = await res.json();
      if (data.success) {
        setIssues(data.issues);
      } else {
        setError(data.errors?.join('\n') || '加载失败');
      }
    } catch {
      setError('网络错误');
    } finally {
      setLoading(false);
    }
  };

  const login = async () => {
    if (!password) return;
    await fetchIssues(password);
    setLoggedIn(true);
  };

  const doAction = async (issueNumber: number, action: string) => {
    try {
      const res = await fetch('/api/review', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-password': password,
        },
        body: JSON.stringify({ issueNumber, action }),
      });
      const data = await res.json();
      if (data.success) {
        await fetchIssues(password);
      } else {
        alert(data.errors?.join('\n') || '操作失败');
      }
    } catch {
      alert('网络错误');
    }
  };

  const filtered = issues.filter((issue) => {
    const s = statusFromLabels(issue.labels.map((l) => l.name));
    if (filter === 'all') return true;
    return s === filter;
  });

  const parseQQ = (title: string) => title.replace('入群申请:', '').trim();

  if (!loggedIn) {
    return (
      <main className="max-w-md mx-auto p-6">
        <h1 className="text-2xl font-bold mb-4">管理员登录</h1>
        <input
          type="password"
          className="w-full border border-gray-300 rounded-lg px-3 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
          placeholder="管理密码"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && login()}
        />
        <button
          onClick={login}
          className="w-full bg-primary-600 text-white rounded-lg py-2 font-medium hover:bg-primary-700"
        >
          进入审核面板
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-5xl mx-auto p-6">
      <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-6 gap-3">
        <h1 className="text-2xl font-bold">入群申请审核面板</h1>
        <button
          onClick={() => fetchIssues(password)}
          disabled={loading}
          className="px-4 py-2 bg-gray-100 rounded-lg hover:bg-gray-200 disabled:opacity-50"
        >
          {loading ? '加载中...' : '刷新'}
        </button>
      </div>

      {error && (
        <div className="bg-red-50 text-red-700 p-3 rounded-lg mb-4">{error}</div>
      )}

      <div className="flex gap-2 flex-wrap mb-4">
        {[
          'all',
          'pending-review',
          'auto-approved',
          'manual-review',
          'approved',
          'rejected',
          'done',
        ].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1 rounded-full text-sm transition-colors ${
              filter === s
                ? 'bg-primary-600 text-white'
                : 'bg-gray-100 hover:bg-gray-200'
            }`}
          >
            {STATUS_TEXT[s] || '全部'}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.length === 0 && (
          <div className="text-gray-500 text-center py-12">暂无申请</div>
        )}
        {filtered.map((issue) => {
          const s = statusFromLabels(issue.labels.map((l) => l.name));
          const qq = parseQQ(issue.title);
          return (
            <div
              key={issue.number}
              className="bg-white p-4 rounded-xl shadow border border-gray-100"
            >
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={`px-2 py-1 rounded text-xs font-medium ${STATUS_COLOR[s]}`}
                  >
                    {STATUS_TEXT[s]}
                  </span>
                  <a
                    href={issue.html_url}
                    target="_blank"
                    rel="noreferrer"
                    className="text-blue-600 hover:underline font-medium"
                  >
                    #{issue.number}
                  </a>
                  <span className="font-mono text-lg font-semibold">{qq}</span>
                </div>
                <div className="text-sm text-gray-500">
                  {new Date(issue.created_at).toLocaleString('zh-CN')}
                </div>
              </div>

              <pre className="mt-3 text-sm text-gray-700 bg-gray-50 p-3 rounded-lg overflow-auto whitespace-pre-wrap">
                {issue.body}
              </pre>

              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  onClick={() => navigator.clipboard.writeText(qq)}
                  className="px-3 py-1 text-sm border border-gray-300 rounded-lg hover:bg-gray-100"
                >
                  复制 QQ
                </button>
                <button
                  onClick={() => doAction(issue.number, 'approved')}
                  className="px-3 py-1 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  已通过
                </button>
                <button
                  onClick={() => doAction(issue.number, 'done')}
                  className="px-3 py-1 text-sm bg-purple-600 text-white rounded-lg hover:bg-purple-700"
                >
                  QQ 操作完成
                </button>
                <button
                  onClick={() => doAction(issue.number, 'manual')}
                  className="px-3 py-1 text-sm bg-yellow-500 text-white rounded-lg hover:bg-yellow-600"
                >
                  转人工
                </button>
                <button
                  onClick={() => doAction(issue.number, 'rejected')}
                  className="px-3 py-1 text-sm bg-red-600 text-white rounded-lg hover:bg-red-700"
                >
                  拒绝
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </main>
  );
}
