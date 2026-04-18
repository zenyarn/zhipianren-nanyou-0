import Link from 'next/link';

import { AuthForm } from '@/components/auth/auth-form';

type LoginPageProps = {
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

export default async function LoginPage({ searchParams }: LoginPageProps) {
  const { redirect } = await searchParams;

  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top,_rgba(251,113,133,0.2),_transparent_35%),linear-gradient(135deg,_#fff1f2_0%,_#fff7ed_45%,_#fdf2f8_100%)] px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center gap-10 lg:grid lg:grid-cols-[1.1fr_0.9fr]">
        <section className="hidden lg:block">
          <Link href="/" className="inline-flex text-sm font-medium text-slate-500 hover:text-slate-700">
            返回首页
          </Link>
          <div className="mt-8 space-y-5">
            <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Paper Lover</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-tight text-slate-900">
              登录之后，你的每一句心动聊天都会被好好保存。
            </h1>
            <p className="max-w-lg text-base leading-7 text-slate-600">
              选中喜欢的男友后，由你先发出第一条消息。聊天记录会归属到你的账号，之后回来还能继续聊下去。
            </p>
          </div>
        </section>

        <section className="w-full max-w-md justify-self-end">
          <AuthForm mode="login" redirect={normalizeRedirect(redirect)} />
        </section>
      </div>
    </main>
  );
}
