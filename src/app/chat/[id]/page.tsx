import { redirect } from 'next/navigation';

import { ChatPageClient } from '@/components/chat/chat-page-client';
import { type BoyfriendStyle, getBoyfriendById } from '@/lib/boyfriends';
import { getCurrentUser } from '@/lib/auth-session';

type ChatPageProps = {
  params: Promise<{
    id: string;
  }>;
};

export default async function ChatPage({ params }: ChatPageProps) {
  const { id } = await params;
  const user = await getCurrentUser();

  if (!user) {
    redirect(`/login?redirect=${encodeURIComponent(`/chat/${id}`)}`);
  }

  const boyfriendId = id as BoyfriendStyle;

  if (!getBoyfriendById(boyfriendId)) {
    redirect('/');
  }

  return <ChatPageClient boyfriendId={boyfriendId} />;
}
