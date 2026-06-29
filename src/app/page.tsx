'use client';

import { useState } from 'react';

export default function HomePage() {
  const [form, setForm] = useState({
    qq: '',
    reason: '',
    source: '',
    agreement: false,
  });
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<{
    success?: boolean;
    message?: string;
  } | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setResult({
          success: true,
          message: `提交成功！申请编号 #${data.issueNumber}，请等待管理员审核。`,
        });
        setForm({ qq: '', reason: '', source: '', agreement: false });
      } else {
        setResult({
          success: false,
          message: data.errors?.join('\n') || '提交失败，请检查填写内容',
        });
      }
    } catch {
      setResult({ success: false, message: '网络错误，请稍后重试' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-2xl mx-auto p-6">
      <h1 className="text-3xl font-bold mb-2">QQ 群入群申请</h1>
      <p className="text-gray-600 mb-6">
        填写以下信息，提交后将由管理员通过 GitHub 进行智能化审核。
      </p>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-6 rounded-xl shadow space-y-4"
      >
        <div>
          <label className="block font-medium mb-1" htmlFor="qq">
            QQ 号
          </label>
          <input
            id="qq"
            type="text"
            inputMode="numeric"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            value={form.qq}
            onChange={(e) => setForm({ ...form, qq: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block font-medium mb-1" htmlFor="reason">
            申请理由
          </label>
          <textarea
            id="reason"
            rows={4}
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="请简述您想加入本群的原因，至少 10 个字符"
            value={form.reason}
            onChange={(e) => setForm({ ...form, reason: e.target.value })}
            required
          />
        </div>

        <div>
          <label className="block font-medium mb-1" htmlFor="source">
            入群来源 / 邀请人
          </label>
          <input
            id="source"
            type="text"
            className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-primary-500"
            placeholder="例如：朋友推荐 / B站 / 论坛"
            value={form.source}
            onChange={(e) => setForm({ ...form, source: e.target.value })}
            required
          />
        </div>

        <label className="flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={form.agreement}
            onChange={(e) => setForm({ ...form, agreement: e.target.checked })}
            required
          />
          <span>我已阅读并同意群规</span>
        </label>

        <button
          type="submit"
          disabled={loading}
          className="w-full bg-primary-600 text-white rounded-lg py-2 font-medium hover:bg-primary-700 disabled:opacity-50 transition-colors"
        >
          {loading ? '提交中...' : '提交申请'}
        </button>

        {result && (
          <div
            className={`p-3 rounded-lg whitespace-pre-line ${
              result.success
                ? 'bg-green-50 text-green-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {result.message}
          </div>
        )}
      </form>
    </main>
  );
}
