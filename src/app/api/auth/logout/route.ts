import { NextResponse } from 'next/server';

import { clearAuthCookie } from '@/lib/auth';

export async function POST() {
  try {
    await clearAuthCookie();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Logout error:', error);
    return NextResponse.json(
      { success: false, error: '退出失败，请稍后重试' },
      { status: 500 }
    );
  }
}
