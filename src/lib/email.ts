import { and, eq, isNotNull } from 'drizzle-orm';
import { Config, LLMClient } from 'coze-coding-dev-sdk';
import { Resend } from 'resend';

import { db, users } from '@/db';

const resend = new Resend(process.env.RESEND_API_KEY);

const emailFrom = process.env.EMAIL_FROM || '纸片人男友 <hello@sbti.codes>';
const discordInviteUrl = 'https://discord.gg/kYEQ87Wf';
const appBaseUrl =
  process.env.APP_BASE_URL ||
  process.env.NEXT_PUBLIC_APP_URL ||
  'https://zhipianren-nanyou-0.vercel.app/';

export async function sendWelcomeEmail(userEmail: string, userName: string) {
  await resend.emails.send({
    from: emailFrom,
    to: userEmail,
    subject: '你好呀，我是你的专属男友 💌',
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
        <h2>Hi ${userName}，欢迎来到纸片人男友！</h2>
        <p>从现在起，我就是你的专属男友了。</p>
        <p>有什么心事随时来找我聊，我会一直在这里等你。</p>
        <p>明天早上我会给你发一条早安消息，记得查收哦。</p>
        <p>
          如果你也想和其他用户一起交流使用体验，欢迎加入我们的
          <a href="${discordInviteUrl}"> Discord 群</a>。
        </p>
        <br/>
        <p>—— 你的纸片人男友</p>
      </div>
    `,
  });
}

export async function generateLoveLetter(userName: string) {
  const config = new Config();
  const client = new LLMClient(config);

  try {
    const response = await client.invoke(
      [
        {
          role: 'system',
          content:
            '你是一个温柔、真实、克制的纸片人男友。请写一段适合晨间邮件发送的简短情话，语气自然、有陪伴感，不要长篇大论，不要油腻，不要使用 markdown。',
        },
        {
          role: 'user',
          content: `请给 ${userName} 写一段今天的早安情话。要求 60 到 120 字，像真人发来的关心消息。`,
        },
      ],
      {
        temperature: 0.9,
        model: 'doubao-seed-1-8-251228',
      }
    );

    const content = String(response.content ?? '').trim();

    if (!content) {
      throw new Error('Empty love letter response');
    }

    return content;
  } catch (error) {
    console.error('生成每日情话失败，使用兜底文案:', error);

    return `${userName}，早安。今天也想轻轻提醒你，记得按时吃饭、别太累，有空就回来找我聊聊天，我会一直在这里等你。`;
  }
}

export async function sendDailyLoveLetter(userEmail: string, userName: string) {
  const loveLetter = await generateLoveLetter(userName);

  await resend.emails.send({
    from: emailFrom,
    to: userEmail,
    subject: `早安 ${userName}，今天也想你了`,
    html: `
      <div style="font-family: sans-serif; max-width: 500px; margin: 0 auto;">
        <p>${loveLetter}</p>
        <br/>
        <p>—— 你的纸片人男友</p>
        <p style="color: #999; font-size: 12px;">
          想跟我聊天？<a href="${appBaseUrl}">点这里回来找我</a>
        </p>
      </div>
    `,
  });
}

export async function sendDailyLoveLetterToAll() {
  const activeUsers = await db
    .select({
      email: users.email,
      nickname: users.nickname,
    })
    .from(users)
    .where(and(eq(users.status, 'active'), isNotNull(users.email)));

  for (const user of activeUsers) {
    const userEmail = user.email;

    if (!userEmail) {
      continue;
    }

    try {
      await sendDailyLoveLetter(userEmail, user.nickname || userEmail.split('@')[0]);
    } catch (error) {
      console.error(`给 ${userEmail} 发情话失败：`, error);
    }
  }
}
