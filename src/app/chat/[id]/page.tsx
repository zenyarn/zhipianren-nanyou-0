import { redirect } from 'next/navigation';
import { and, asc, desc, eq } from 'drizzle-orm';

import { ChatPageClient } from '@/components/chat/chat-page-client';
import { conversations, db, messages } from '@/db';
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

  const [conversation] = await db
    .select({
      id: conversations.id,
    })
    .from(conversations)
    .where(
      and(
        eq(conversations.userId, user.id),
        eq(conversations.boyfriendId, boyfriendId),
        eq(conversations.status, 'active')
      )
    )
    .orderBy(desc(conversations.updatedAt))
    .limit(1);

  const initialMessages = conversation
    ? await db
        .select({
          id: messages.id,
          role: messages.role,
          content: messages.content,
          imageUrl: messages.imageUrl,
          timestamp: messages.createdAt,
        })
        .from(messages)
        .where(eq(messages.conversationId, conversation.id))
        .orderBy(asc(messages.sequence))
    : [];

  return (
    <ChatPageClient
      boyfriendId={boyfriendId}
      initialConversationId={conversation?.id ?? null}
      initialMessages={initialMessages.map((message) => ({
        id: message.id,
        role: message.role as 'user' | 'assistant',
        content: message.content,
        imageUrl: message.imageUrl ?? undefined,
        timestamp: message.timestamp.toISOString(),
      }))}
    />
  );
}
