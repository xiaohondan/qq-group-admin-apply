import { NextRequest, NextResponse } from 'next/server';
import { setLabels, addComment } from '@/lib/github';
import { config } from '@/lib/config';
import rules from '@/lib/rules.json';

const statusMap: Record<string, string> = {
  approved: rules.statusLabels.approved,
  rejected: rules.statusLabels.rejected,
  manual: rules.statusLabels.manualReview,
  done: rules.statusLabels.done,
};

function verifyAdmin(request: NextRequest) {
  return request.headers.get('x-admin-password') === config.adminPassword;
}

export async function POST(request: NextRequest) {
  if (!verifyAdmin(request)) {
    return NextResponse.json(
      { success: false, errors: ['未授权'] },
      { status: 401 }
    );
  }

  try {
    const { issueNumber, action } = await request.json();
    if (!issueNumber || !action || !statusMap[action]) {
      return NextResponse.json(
        { success: false, errors: ['参数错误'] },
        { status: 400 }
      );
    }

    const label = statusMap[action];
    const groupNumber = config.groupNumber;

    let comment = '';
    if (action === 'approved') {
      comment = `✅ 管理员已通过此申请。请申请人手动添加 QQ 群：${groupNumber}。`;
    } else if (action === 'rejected') {
      comment = '❌ 管理员已拒绝此申请。';
    } else if (action === 'manual') {
      comment = '⚠️ 管理员认为需要进一步人工审核。';
    } else if (action === 'done') {
      comment = '🎉 QQ 加群操作已完成。';
    }

    await setLabels(issueNumber, [label]);
    if (comment) await addComment(issueNumber, comment);

    return NextResponse.json({ success: true });
  } catch (err: any) {
    console.error('[api/review] error:', err);
    return NextResponse.json(
      { success: false, errors: [err.message || '操作失败'] },
      { status: 500 }
    );
  }
}
