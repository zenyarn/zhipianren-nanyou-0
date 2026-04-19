'use client';

import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { AuthNav } from '@/components/auth/auth-nav';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { boyfriends } from '@/lib/boyfriends';

const discordInviteUrl = 'https://discord.gg/kYEQ87Wf';

type HomePageClientProps = {
  currentUser: {
    id: string;
    email: string | null;
    nickname: string | null;
  } | null;
};

export function HomePageClient({ currentUser }: HomePageClientProps) {
  const router = useRouter();

  const handleSelect = (boyfriendId: string) => {
    router.push(`/chat/${boyfriendId}`);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-gray-900">
      <div className="container mx-auto px-4 py-12 max-w-6xl">
        <div className="mb-8 flex justify-end">
          <AuthNav initialUser={currentUser} />
        </div>

        <div className="text-center mb-12">
          <h1 className="text-4xl md:text-5xl font-bold bg-gradient-to-r from-pink-500 via-purple-500 to-blue-500 bg-clip-text text-transparent mb-4">
            纸片人男友
          </h1>
          <p className="text-lg text-gray-600 dark:text-gray-300">
            选择你的心动男友，开启浪漫对话 💕
          </p>
          <p className="mt-3 text-sm text-gray-500 dark:text-gray-400">
            登录后即可保存属于你的聊天记录，由你来发出第一句心动开场白。
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {boyfriends.map((bf) => (
            <Card
              key={bf.id}
              className="group cursor-pointer transition-all duration-300 hover:scale-105 hover:shadow-xl border-2 border-transparent hover:border-pink-300 dark:hover:border-pink-600 bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm"
              onClick={() => handleSelect(bf.id)}
            >
              <CardContent className="p-6">
                <div className="text-center mb-4">
                  <div className="w-24 h-24 mx-auto rounded-full overflow-hidden ring-4 ring-white/80 dark:ring-gray-800/80 shadow-lg mb-3 group-hover:scale-110 transition-transform">
                    <Image
                      src={bf.avatar}
                      alt={`${bf.name}头像`}
                      width={96}
                      height={96}
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <h2 className="text-2xl font-bold text-gray-800 dark:text-gray-100">
                    {bf.name}
                  </h2>
                  <p className="text-sm text-gray-500 dark:text-gray-400">
                    {bf.age}岁 · {bf.style}
                  </p>
                </div>

                <p className="text-sm text-gray-600 dark:text-gray-300 text-center mb-4 min-h-[60px]">
                  {bf.description}
                </p>

                <div className="flex flex-wrap gap-2 justify-center mb-4">
                  {bf.traits.map((trait) => (
                    <span
                      key={trait}
                      className="px-3 py-1 text-xs rounded-full bg-pink-100 dark:bg-pink-900/30 text-pink-600 dark:text-pink-300"
                    >
                      {trait}
                    </span>
                  ))}
                </div>

                <Button
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
                  onClick={(event) => {
                    event.stopPropagation();
                    handleSelect(bf.id);
                  }}
                >
                  选择 {bf.name}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-12 border-t border-white/60 pt-6 text-center text-sm text-gray-500 dark:border-gray-700/60 dark:text-gray-400">
          <p>点击男友卡片开始聊天 💬</p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-4">
            <Link
              href="/contact"
              className="font-medium text-pink-600 transition-colors hover:text-pink-700 dark:text-pink-300 dark:hover:text-pink-200"
            >
              联系我们
            </Link>
            <span className="text-gray-300 dark:text-gray-600">|</span>
            <Link
              href={discordInviteUrl}
              target="_blank"
              rel="noreferrer"
              className="font-medium text-pink-600 transition-colors hover:text-pink-700 dark:text-pink-300 dark:hover:text-pink-200"
            >
              加入 Discord 群
            </Link>
            <span className="text-gray-300 dark:text-gray-600">|</span>
            <span>需要帮助或想提建议，欢迎随时来信</span>
          </div>
        </div>
      </div>
    </div>
  );
}
