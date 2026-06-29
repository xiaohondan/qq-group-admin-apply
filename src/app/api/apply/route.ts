import { NextRequest, NextResponse } from 'next/server';
import {
  createIssue,
  searchOpenIssuesByQQ,
} from '@/lib/github';
import { validateApplication, containsBannedKeyword } from '@/lib/apply';
import rules from '@/lib/rules.json';

export async function POST(request: NextRequest) {
  try {
    const data = await request.json();
    const { ok, errors } = validateApplication(data);

    if (!ok) {
      return NextResponse.json(
        { success: false, errors },
        { status: 400 }
      );
    }

    const fullText = `${data.qq} ${data.reason} ${data.source}`;
    const banned = containsBannedKeyword(fullText);
    if (banned.length > 0) {
      return NextResponse.json(
        { success: false, errors: [`申请内容包含敏感词：${banned.join('、')}`] },
        { status: 400 }
      );
    }

    const qq = data.qq.trim();
    const existing = await searchOpenIssuesByQQ(qq);
    if (existing.length > 0) {
      return NextResponse.json(
        { success: false, errors: ['该 QQ 号已存在未处理申请，请勿重复提交'] },
        { status: 409 }
      );
    }

    const body = `<!--AUTO-REVIEW-DATA-->
QQ: ${qq}
申请理由: ${data.reason.trim()}
入群来源: ${data.source.trim()}
已读群规: ${data.agreement ? '是' : '否'}
提交时间: ${new Date().toISOString()}
<!--/AUTO-REVIEW-DATA-->

请等待管理员审核。`;

    const issue = await createIssue(
      `入群申请: ${qq}`,
      body,
      [rules.statusLabels.pending]
    );

    return NextResponse.json({
      success: true,
      issueNumber: issue.number,
      issueUrl: issue.html_url,
    });
  } catch (err: any) {
    console.error('[api/apply] error:', err);
    return NextResponse.json(
      { success: false, errors: [err.message || '服务器错误'] },
      { status: 500 }
    );
  }
}
