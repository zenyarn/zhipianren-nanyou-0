import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,113,133,0.18),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.16),_transparent_28%),linear-gradient(135deg,_#fff1f2_0%,_#fff7ed_45%,_#f5f3ff_100%)] px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center justify-center">
        <div className="w-full max-w-2xl rounded-[2rem] border border-pink-100 bg-white/90 px-8 py-10 text-center shadow-xl backdrop-blur-sm sm:px-12">
          <p className="text-sm uppercase tracking-[0.35em] text-pink-500">404</p>
          <h1 className="mt-4 text-4xl font-semibold leading-tight text-slate-900 sm:text-5xl">
            这个页面好像走丢了
          </h1>
          <p className="mx-auto mt-5 max-w-xl text-base leading-7 text-slate-500">
            你可以先回到首页继续逛逛。如果你是从某个失效链接进来的，或者在使用过程中遇到了问题，也欢迎直接联系我们告诉我。
          </p>

          <div className="mt-8 flex flex-col justify-center gap-3 sm:flex-row">
            <Link
              href="/"
              className="inline-flex items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-6 py-3 text-sm font-medium text-white transition-colors hover:from-pink-600 hover:to-rose-600"
            >
              返回首页
            </Link>
            <Link
              href="/contact"
              className="inline-flex items-center justify-center rounded-full border border-pink-200 bg-white px-6 py-3 text-sm font-medium text-slate-700 transition-colors hover:border-pink-300 hover:text-pink-600"
            >
              遇到问题？联系我们
            </Link>
          </div>
        </div>
      </div>
    </main>
  );
}
