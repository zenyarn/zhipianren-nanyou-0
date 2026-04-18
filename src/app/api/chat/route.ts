import { NextRequest } from 'next/server';
import { and, asc, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { conversations, db, messages } from '@/db';
import { getBoyfriendById, BoyfriendStyle } from '@/lib/boyfriends';
import { getCurrentUser } from '@/lib/auth-session';

// 移除edge runtime以支持Node.js模块

const chatRequestSchema = z.object({
  boyfriendId: z.string().min(1),
  conversationId: z.string().uuid().nullable().optional(),
  message: z.string().trim().min(1),
});

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const body = await request.json();
    const parsed = chatRequestSchema.safeParse(body);

    if (!parsed.success) {
      return new Response(
        JSON.stringify({ error: parsed.error.issues[0]?.message ?? 'Invalid request body' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { boyfriendId, conversationId, message } = parsed.data;

    const boyfriend = getBoyfriendById(boyfriendId as BoyfriendStyle);
    if (!boyfriend) {
      return new Response(
        JSON.stringify({ error: 'Boyfriend not found' }),
        { status: 404, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new LLMClient(config, customHeaders);

    let activeConversationId = conversationId ?? null;
    let nextSequence = 1;

    if (activeConversationId) {
      const [existingConversation] = await db
        .select({
          id: conversations.id,
        })
        .from(conversations)
        .where(
          and(
            eq(conversations.id, activeConversationId),
            eq(conversations.userId, user.id),
            eq(conversations.boyfriendId, boyfriend.id)
          )
        )
        .limit(1);

      if (!existingConversation) {
        return new Response(
          JSON.stringify({ error: 'Conversation not found' }),
          { status: 404, headers: { 'Content-Type': 'application/json' } }
        );
      }
    } else {
      const [createdConversation] = await db
        .insert(conversations)
        .values({
          userId: user.id,
          boyfriendId: boyfriend.id,
          title: message.slice(0, 30),
        })
        .returning({
          id: conversations.id,
        });

      activeConversationId = createdConversation.id;
    }

    const historicalMessages = await db
      .select({
        role: messages.role,
        content: messages.content,
        sequence: messages.sequence,
      })
      .from(messages)
      .where(eq(messages.conversationId, activeConversationId))
      .orderBy(asc(messages.sequence));

    const lastMessage = historicalMessages[historicalMessages.length - 1];
    nextSequence = lastMessage ? lastMessage.sequence + 1 : 1;

    const [userMessage] = await db
      .insert(messages)
      .values({
        conversationId: activeConversationId,
        role: 'user',
        content: message,
        sequence: nextSequence,
      })
      .returning({
        id: messages.id,
      });

    await db
      .update(conversations)
      .set({
        title: historicalMessages.length === 0 ? message.slice(0, 30) : undefined,
        startedByUserMessageId: historicalMessages.length === 0 ? userMessage.id : undefined,
        messageCount: sql`${conversations.messageCount} + 1`,
        lastMessageAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(conversations.id, activeConversationId));

    const chatMessages = [
      {
        role: 'system' as const,
        content: boyfriend.systemPrompt,
      },
      ...historicalMessages.map((item) => ({
        role: item.role as 'user' | 'assistant',
        content: item.content,
      })),
      {
        role: 'user' as const,
        content: message,
      },
    ];

    const stream = client.stream(chatMessages, {
      temperature: 0.85,
      model: 'doubao-seed-1-8-251228',
    });

    const readableStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        let fullContent = '';
        
        try {
          for await (const chunk of stream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              fullContent += text;
              const data = JSON.stringify({ type: 'content', content: text });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }

          const [assistantMessage] = await db
            .insert(messages)
            .values({
              conversationId: activeConversationId,
              role: 'assistant',
              content: fullContent,
              sequence: nextSequence + 1,
              modelName: 'doubao-seed-1-8-251228',
            })
            .returning({
              id: messages.id,
            });

          await db
            .update(conversations)
            .set({
              messageCount: sql`${conversations.messageCount} + 1`,
              lastMessageAt: new Date(),
              updatedAt: new Date(),
            })
            .where(eq(conversations.id, activeConversationId));

          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'meta',
                conversationId: activeConversationId,
                assistantMessageId: assistantMessage.id,
              })}\n\n`
            )
          );
          controller.enqueue(encoder.encode(`data: [DONE]\n\n`));
          controller.close();
        } catch (error) {
          console.error('Stream error:', error);
          const errorData = JSON.stringify({ error: 'Stream failed' });
          controller.enqueue(encoder.encode(`data: ${errorData}\n\n`));
          controller.close();
        }
      },
    });

    return new Response(readableStream, {
      headers: {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        'Connection': 'keep-alive',
      },
    });
  } catch (error) {
    console.error('Chat API error:', error);
    return new Response(
      JSON.stringify({ error: 'Internal server error' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }
}
