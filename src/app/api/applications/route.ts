import { NextRequest, NextResponse } from 'next/server';
import { listIssues } from '@/lib/github';
import { config } from '@/lib/config';

function verifyAdmin(request: NextRequest) {
  return request.headers.get('x-admin-password') === config.adminPassword;
}

export async function GET(request: NextRequest) {
  if (!verifyAdmin(request)) {
    return NextResponse.json(
      { success: false, errors: ['未授权'] },
      { status: 401 }
    );
  }

  try {
    const issues = await listIssues('all');
    return NextResponse.json({ success: true, issues });
  } catch (err: any) {
    console.error('[api/applications] error:', err);
    return NextResponse.json(
      { success: false, errors: [err.message || '加载失败'] },
      { status: 500 }
    );
  }
}
