import Link from 'next/link';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

const contactEmail = 'mfyxyz@gmail.com';

export default function ContactPage() {
  return (
    <main className="min-h-screen bg-[radial-gradient(circle_at_top_left,_rgba(251,113,133,0.18),_transparent_32%),radial-gradient(circle_at_bottom_right,_rgba(168,85,247,0.16),_transparent_28%),linear-gradient(135deg,_#fff1f2_0%,_#fff7ed_45%,_#f5f3ff_100%)] px-4 py-10">
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-5xl items-center gap-10 lg:grid lg:grid-cols-[1.05fr_0.95fr]">
        <section className="hidden lg:block">
          <Link href="/" className="inline-flex text-sm font-medium text-slate-500 hover:text-slate-700">
            返回首页
          </Link>
          <div className="mt-8 space-y-5">
            <p className="text-sm uppercase tracking-[0.35em] text-pink-500">Contact</p>
            <h1 className="max-w-xl text-5xl font-semibold leading-tight text-slate-900">
              有建议、反馈，或者想聊聊这个产品，都可以直接联系我。
            </h1>
            <p className="max-w-lg text-base leading-7 text-slate-600">
              现在先用个人邮箱来承接联系，后面如果产品继续推进，我会再换成更正式的品牌邮箱。
            </p>
          </div>
        </section>

        <section className="mx-auto w-full max-w-md justify-self-end">
          <Card className="w-full border-pink-100 bg-white/90 shadow-xl backdrop-blur-sm">
            <CardHeader className="space-y-2">
              <CardTitle className="text-2xl font-bold text-slate-900">联系我们</CardTitle>
              <CardDescription className="text-sm leading-6 text-slate-500">
                如果你在使用过程中遇到问题，或者想提出功能建议，可以直接发邮件给我。
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="rounded-2xl border border-pink-100 bg-gradient-to-r from-pink-50 to-rose-50 px-4 py-4">
                <p className="text-xs uppercase tracking-[0.25em] text-pink-500">Email</p>
                <a
                  href={`mailto:${contactEmail}`}
                  className="mt-2 block break-all text-lg font-semibold text-slate-900 transition-colors hover:text-pink-600"
                >
                  {contactEmail}
                </a>
              </div>

              <p className="text-sm leading-6 text-slate-500">
                邮件里可以直接写上你遇到的问题、期望增加的功能，或者想分享的使用体验，我会尽量尽快回复。
              </p>

              <div className="flex gap-3">
                <a
                  href={`mailto:${contactEmail}`}
                  className="inline-flex flex-1 items-center justify-center rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:from-pink-600 hover:to-rose-600"
                >
                  发送邮件
                </a>
                <Link
                  href="/"
                  className="inline-flex items-center justify-center rounded-full border border-pink-200 bg-white px-4 py-2.5 text-sm font-medium text-slate-700 transition-colors hover:border-pink-300 hover:text-pink-600"
                >
                  返回首页
                </Link>
              </div>
            </CardContent>
          </Card>
        </section>
      </div>
    </main>
  );
}
