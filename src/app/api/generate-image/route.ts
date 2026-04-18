import { NextRequest, NextResponse } from 'next/server';
import { and, eq } from 'drizzle-orm';
import { z } from 'zod';
import { ImageGenerationClient, Config, HeaderUtils } from 'coze-coding-dev-sdk';
import { nanoid } from 'nanoid';

import { conversations, db, generatedImages, messages } from '@/db';
import { uploadToR2 } from '@/lib/r2';
import { getCurrentUser } from '@/lib/auth-session';

// 移除edge runtime以支持Node.js模块

const imageRequestSchema = z.object({
  prompt: z.string().trim().min(1),
  boyfriendName: z.string().trim().min(1).optional(),
  boyfriendId: z.string().trim().min(1),
  conversationId: z.string().uuid(),
  messageId: z.string().uuid(),
});

function getImageExtension(contentType: string) {
  if (contentType.includes('jpeg') || contentType.includes('jpg')) {
    return 'jpg';
  }

  if (contentType.includes('webp')) {
    return 'webp';
  }

  if (contentType.includes('gif')) {
    return 'gif';
  }

  return 'png';
}

export async function POST(request: NextRequest) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const parsed = imageRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: parsed.error.issues[0]?.message ?? 'Invalid request body' },
        { status: 400 }
      );
    }

    const { prompt, boyfriendName, boyfriendId, conversationId, messageId } = parsed.data;

    const [message] = await db
      .select({
        id: messages.id,
      })
      .from(messages)
      .innerJoin(conversations, eq(messages.conversationId, conversations.id))
      .where(
        and(
          eq(messages.id, messageId),
          eq(messages.conversationId, conversationId),
          eq(conversations.userId, user.id),
          eq(conversations.boyfriendId, boyfriendId)
        )
      )
      .limit(1);

    if (!message) {
      return NextResponse.json(
        { success: false, error: 'Message not found' },
        { status: 404 }
      );
    }

    const customHeaders = HeaderUtils.extractForwardHeaders(request.headers);
    const config = new Config();
    const client = new ImageGenerationClient(config, customHeaders);

    // 根据男友名字优化prompt
    const enhancedPrompt = `${prompt}。人物特征：年轻帅气男性，符合${boyfriendName || '男友'}的形象气质。风格：自然、生活化、温馨。`;

    const response = await client.generate({
      prompt: enhancedPrompt,
      size: '2K',
      watermark: false,
    });

    const helper = client.getResponseHelper(response);

    if (helper.success && helper.imageUrls.length > 0) {
      const tempImageUrl = helper.imageUrls[0];
      const imageResponse = await fetch(tempImageUrl);

      if (!imageResponse.ok) {
        throw new Error(`Failed to download generated image: ${imageResponse.status}`);
      }

      const arrayBuffer = await imageResponse.arrayBuffer();
      const imageBuffer = Buffer.from(arrayBuffer);
      const contentType = imageResponse.headers.get('content-type') || 'image/png';
      const fileExtension = getImageExtension(contentType);
      const fileName = `images/${nanoid()}.${fileExtension}`;
      const permanentUrl = await uploadToR2(imageBuffer, fileName, contentType);

      await db
        .update(messages)
        .set({
          imageUrl: permanentUrl,
          messageType: 'mixed',
        })
        .where(eq(messages.id, messageId));

      await db.insert(generatedImages).values({
        userId: user.id,
        conversationId,
        messageId,
        boyfriendId,
        prompt,
        sourceModel: 'coze-image-generation',
        tempImageUrl,
        r2FileKey: fileName,
        imageUrl: permanentUrl,
        mimeType: contentType,
      });

      return NextResponse.json({
        success: true,
        imageUrl: permanentUrl,
      });
    } else {
      return NextResponse.json(
        { success: false, error: helper.errorMessages.join(', ') },
        { status: 500 }
      );
    }
  } catch (error) {
    console.error('Image generation error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to generate image' },
      { status: 500 }
    );
  }
}
