import Link from 'next/link';

import { AuthForm } from '@/components/auth/auth-form';

type RegisterPageProps = {
  searchParams: Promise<{
    redirect?: string | string[];
  }>;
};

function normalizeRedirect(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0] || '/';
  }

  return value || '/';
}

export default async function RegisterPage({ searchParams }: RegisterPageProps) {
  const { redirect } = await searchParams;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_right,_rgba(244,114,182,0.22),_transparent_30%),linear-gradient(135deg,_#fff7ed_0%,_#fff1f2_50%,_#fdf4ff_100%)] px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center gap-10 lg:grid lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden lg:block">
          <Link href="/" className="inline-flex text-sm font-medium text-slate-500 hover:text-slate-700">
            返回首页
          </Link>
          <div className="mt-8 space-y-5">
            <p className="text-sm uppercase tracking-[0.35em] text-rose-500">Start Your Story</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-tight text-slate-900">
              创建账号，从你发出的第一条消息开始，慢慢养成专属关系。
            </h1>
            <p className="max-w-lg text-base leading-7 text-slate-600">
              注册后你和每位纸片人男友的聊天都能独立保存，后面继续做聊天持久化时也会直接挂到你的用户数据下。
            </p>
          </div>
        </section>

        <section className="w-full max-w-md justify-self-end">
          <AuthForm mode="register" redirect={normalizeRedirect(redirect)} />
        </section>
      </div>
    </main>
  );
}
