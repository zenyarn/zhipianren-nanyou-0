'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { FormEvent, useState } from 'react';

import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';

type AuthMode = 'login' | 'register';

type AuthFormProps = {
  mode: AuthMode;
};

export function AuthForm({ mode }: AuthFormProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get('redirect') || '/';
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [nickname, setNickname] = useState('');
  const [error, setError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isRegister = mode === 'register';

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError('');
    setIsSubmitting(true);

    try {
      const response = await fetch(`/api/auth/${mode}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          password,
          nickname: nickname.trim() || undefined,
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        setError(data.error || '操作失败，请稍后重试');
        return;
      }

      router.replace(redirect);
      router.refresh();
    } catch (submitError) {
      console.error(`${mode} error:`, submitError);
      setError('网络异常，请稍后重试');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Card className="w-full border-pink-100 bg-white/90 shadow-xl backdrop-blur-sm">
      <CardHeader className="space-y-2 text-center">
        <CardTitle className="text-2xl font-bold text-slate-900">
          {isRegister ? '创建你的专属账号' : '登录继续聊天'}
        </CardTitle>
        <CardDescription className="text-sm text-slate-500">
          {isRegister ? '注册后就能保存你和纸片人男友的每一段聊天' : '登录后可继续你之前的心动对话'}
        </CardDescription>
      </CardHeader>
      <CardContent>
        <form className="space-y-4" onSubmit={handleSubmit}>
          {isRegister ? (
            <div className="space-y-2">
              <label className="text-sm font-medium text-slate-700" htmlFor="nickname">
                昵称
              </label>
              <Input
                id="nickname"
                placeholder="怎么称呼你呢"
                value={nickname}
                onChange={(event) => setNickname(event.target.value)}
                maxLength={30}
              />
            </div>
          ) : null}

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="email">
              邮箱
            </label>
            <Input
              id="email"
              type="email"
              placeholder="you@example.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700" htmlFor="password">
              密码
            </label>
            <Input
              id="password"
              type="password"
              placeholder={isRegister ? '至少 8 位密码' : '输入你的密码'}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              minLength={8}
              required
            />
          </div>

          {error ? (
            <p className="rounded-lg bg-rose-50 px-3 py-2 text-sm text-rose-600">{error}</p>
          ) : null}

          <Button
            type="submit"
            className="w-full bg-gradient-to-r from-pink-500 to-rose-500 text-white hover:from-pink-600 hover:to-rose-600"
            disabled={isSubmitting}
          >
            {isSubmitting ? '处理中...' : isRegister ? '注册并开始聊天' : '登录'}
          </Button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-500">
          {isRegister ? '已经有账号了？' : '还没有账号？'}{' '}
          <Link
            href={`${isRegister ? '/login' : '/register'}${
              redirect ? `?redirect=${encodeURIComponent(redirect)}` : ''
            }`}
            className="font-medium text-pink-600 hover:text-pink-700"
          >
            {isRegister ? '去登录' : '立即注册'}
          </Link>
        </p>
      </CardContent>
    </Card>
  );
}
