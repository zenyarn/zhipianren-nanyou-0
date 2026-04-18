'use client';

import { useEffect, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';

import { Button } from '@/components/ui/button';

type AuthUser = {
  id: string;
  email: string | null;
  nickname: string | null;
};

type AuthNavProps = {
  initialUser?: AuthUser | null;
};

export function AuthNav({ initialUser = null }: AuthNavProps) {
  const router = useRouter();
  const [user, setUser] = useState<AuthUser | null>(initialUser);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    let isMounted = true;

    async function loadUser() {
      try {
        const response = await fetch('/api/auth/me', {
          cache: 'no-store',
        });
        const data = await response.json();

        if (!isMounted || !data.success) {
          return;
        }

        setUser(data.user);
      } catch (error) {
        console.error('Load auth user failed:', error);
      }
    }

    loadUser();

    return () => {
      isMounted = false;
    };
  }, [initialUser]);

  async function handleLogout() {
    startTransition(async () => {
      await fetch('/api/auth/logout', {
        method: 'POST',
      });
      setUser(null);
      router.refresh();
    });
  }

  if (!user) {
    return (
      <div className="flex items-center gap-3">
        <Button variant="outline" onClick={() => router.push('/login')}>
          登录
        </Button>
        <Button
          className="bg-gradient-to-r from-pink-500 to-purple-500 text-white hover:from-pink-600 hover:to-purple-600"
          onClick={() => router.push('/register')}
        >
          注册
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-3">
      <div className="hidden text-right sm:block">
        <p className="text-sm font-medium text-slate-700">{user.nickname || '已登录用户'}</p>
        <p className="text-xs text-slate-500">{user.email}</p>
      </div>
      <Button variant="outline" onClick={handleLogout} disabled={isPending}>
        {isPending ? '退出中...' : '退出登录'}
      </Button>
    </div>
  );
}
