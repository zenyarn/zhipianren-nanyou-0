import { NextRequest } from 'next/server';
import { LLMClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { getBoyfriendById, BoyfriendStyle } from '@/lib/boyfriends';
import { getCurrentUser } from '@/lib/auth-session';

// 移除edge runtime以支持Node.js模块

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return new Response(
        JSON.stringify({ error: 'Unauthorized' }),
        { status: 401, headers: { 'Content-Type': 'application/json' } }
      );
    }

    const { boyfriendId, messages } = await request.json();

    if (!boyfriendId || !messages) {
      return new Response(
        JSON.stringify({ error: 'Missing boyfriendId or messages' }),
        { status: 400, headers: { 'Content-Type': 'application/json' } }
      );
    }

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

    // 构建消息列表
    const chatMessages = [
      {
        role: 'system' as const,
        content: boyfriend.systemPrompt,
      },
      ...messages,
    ];

    // 使用流式输出
    const stream = client.stream(chatMessages, {
      temperature: 0.85,
      model: 'doubao-seed-1-8-251228',
    });

    // 创建 ReadableStream 用于 SSE
    const readableStream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder();
        
        try {
          for await (const chunk of stream) {
            if (chunk.content) {
              const text = chunk.content.toString();
              const data = JSON.stringify({ content: text });
              controller.enqueue(encoder.encode(`data: ${data}\n\n`));
            }
          }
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
