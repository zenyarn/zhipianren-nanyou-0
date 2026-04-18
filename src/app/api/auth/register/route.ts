import { NextRequest, NextResponse } from 'next/server';
import { eq } from 'drizzle-orm';
import { z } from 'zod';

import { db, users } from '@/db';
import { createSessionToken, hashPassword, setAuthCookie } from '@/lib/auth';

import { sendWelcomeEmail } from '@/lib/email';

const registerSchema = z.object({
  email: z.string().trim().email('请输入正确的邮箱地址').transform((value) => value.toLowerCase()),
  password: z.string().min(8, '密码至少需要 8 位'),
  nickname: z.string().trim().min(1, '昵称不能为空').max(30).optional(),
});

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const parsed = registerSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          success: false,
          error: parsed.error.issues[0]?.message ?? '请求参数不正确',
        },
        { status: 400 }
      );
    }

    const { email, password, nickname } = parsed.data;

    const [existingUser] = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.email, email))
      .limit(1);

    if (existingUser) {
      return NextResponse.json(
        { success: false, error: '该邮箱已注册' },
        { status: 409 }
      );
    }

    const passwordHash = await hashPassword(password);

    const [user] = await db
      .insert(users)
      .values({
        email,
        passwordHash,
        nickname: nickname || email.split('@')[0],
      })
      .returning({
        id: users.id,
        email: users.email,
        nickname: users.nickname,
      });

    try {
      await sendWelcomeEmail(
        user.email ?? email,
        user.nickname ?? email.split('@')[0]
      );
    } catch (error) {
      console.error('欢迎邮件发送失败:', error);
    }

    const token = await createSessionToken({
      userId: user.id,
      email: user.email ?? email,
    });

    await setAuthCookie(token);

    return NextResponse.json({
      success: true,
      user,
    });
  } catch (error) {
    console.error('Register error:', error);
    return NextResponse.json(
      { success: false, error: '注册失败，请稍后重试' },
      { status: 500 }
    );
  }
}
