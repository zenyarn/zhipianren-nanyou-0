import type { Metadata } from 'next';
import { Inspector } from 'react-dev-inspector';
import './globals.css';

export const metadata: Metadata = {
  title: {
    default: '纸片人男友 | 你的心动AI男友',
    template: '%s | 纸片人男友',
  },
  description:
    '选择你的心动男友，开启浪漫对话。四种不同风格的AI男友等你来撩～',
  keywords: [
    '纸片人男友',
    'AI男友',
    '虚拟男友',
    '聊天',
    '恋爱',
    '高冷男友',
    '暖男',
    '小奶狗',
    '霸道总裁',
  ],
  authors: [{ name: 'Coze Code Team', url: 'https://code.coze.cn' }],
  generator: 'Coze Code',
  // icons: {
  //   icon: '',
  // },
  openGraph: {
    title: '纸片人男友 | 你的心动AI男友',
    description:
      '选择你的心动男友，开启浪漫对话。四种不同风格的AI男友等你来撩～',
    url: 'https://code.coze.cn',
    siteName: '纸片人男友',
    locale: 'zh_CN',
    type: 'website',
    // images: [
    //   {
    //     url: '',
    //     width: 1200,
    //     height: 630,
    //     alt: '扣子编程 - 你的 AI 工程师',
    //   },
    // ],
  },
  // twitter: {
  //   card: 'summary_large_image',
  //   title: 'Coze Code | Your AI Engineer is Here',
  //   description:
  //     'Build and deploy full-stack applications through AI conversation. No env setup, just flow.',
  //   // images: [''],
  // },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const isDev = process.env.COZE_PROJECT_ENV === 'DEV';

  return (
    <html lang="en">
      <body className={`antialiased`}>
        {isDev && <Inspector />}
        {children}
      </body>
    </html>
  );
}
