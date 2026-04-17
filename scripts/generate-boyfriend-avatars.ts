import { mkdir, writeFile } from 'fs/promises';
import path from 'path';
import { config as loadEnv } from 'dotenv';
import { Config, ImageGenerationClient } from 'coze-coding-dev-sdk';

loadEnv({ path: '.env.local' });

interface AvatarSpec {
  id: string;
  name: string;
  outputName: string;
  prompt: string;
}

const avatars: AvatarSpec[] = [
  {
    id: 'cool',
    name: '顾寒',
    outputName: 'gu-han.png',
    prompt:
      '为恋爱聊天应用生成一张二次元写实融合风格的男性头像，正方形构图，近景半身，单人，男性 27 岁，黑色短发，眉眼冷峻，西装或白衬衫，克制禁欲系，高冷总裁气质，外冷内热，眼神沉稳，背景简洁高级，偏冷调的灰蓝色和银色，中心构图，适合作为移动端 app 头像，高细节，无文字，无水印。',
  },
  {
    id: 'warm',
    name: '林晨',
    outputName: 'lin-chen.png',
    prompt:
      '为恋爱聊天应用生成一张二次元写实融合风格的男性头像，正方形构图，近景半身，单人，男性 26 岁，清爽短发，笑容温柔，穿浅色针织衫或休闲衬衫，阳光暖男气质，温柔体贴，亲和自然，背景简洁温暖，金色与奶油橙色晨光氛围，中心构图，适合作为移动端 app 头像，高细节，无文字，无水印。',
  },
  {
    id: 'puppy',
    name: '江小白',
    outputName: 'jiang-xiaobai.png',
    prompt:
      '为恋爱聊天应用生成一张二次元写实融合风格的男性头像，正方形构图，近景半身，单人，男性 22 岁，蓬松黑发，五官清秀，表情元气可爱，穿连帽卫衣或校园休闲装，小奶狗气质，青春活力，带一点撒娇感，背景简洁明亮，天空蓝和柔和白色，中心构图，适合作为移动端 app 头像，高细节，无文字，无水印。',
  },
  {
    id: 'bossy',
    name: '秦烈',
    outputName: 'qin-lie.png',
    prompt:
      '为恋爱聊天应用生成一张二次元写实融合风格的男性头像，正方形构图，近景半身，单人，男性 29 岁，利落背头或短发，深色西装，神情强势自信，霸道总裁气质，压迫感与保护欲并存，背景简洁商务感，黑金和暗红色调，中心构图，适合作为移动端 app 头像，高细节，无文字，无水印。',
  },
];

function inferExtension(contentType: string | null): string {
  if (!contentType) return '.png';
  if (contentType.includes('png')) return '.png';
  if (contentType.includes('webp')) return '.webp';
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return '.jpg';
  return '.png';
}

async function downloadImage(url: string, outputPathWithoutExt: string): Promise<string> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Failed to download generated image: ${response.status} ${response.statusText}`);
  }

  const arrayBuffer = await response.arrayBuffer();
  const extension = inferExtension(response.headers.get('content-type'));
  const finalPath = `${outputPathWithoutExt}${extension}`;
  await writeFile(finalPath, Buffer.from(arrayBuffer));
  return finalPath;
}

async function main() {
  const config = new Config();
  const client = new ImageGenerationClient(config);
  const outputDir = path.join(process.cwd(), 'public', 'avatars');

  await mkdir(outputDir, { recursive: true });

  for (const avatar of avatars) {
    console.log(`Generating avatar for ${avatar.name}...`);
    const response = await client.generate({
      prompt: avatar.prompt,
      size: '2K',
      watermark: false,
    });

    const helper = client.getResponseHelper(response);
    if (!helper.success || helper.imageUrls.length === 0) {
      throw new Error(`Image generation failed for ${avatar.name}: ${helper.errorMessages.join(', ')}`);
    }

    const basePath = path.join(outputDir, path.parse(avatar.outputName).name);
    const savedPath = await downloadImage(helper.imageUrls[0], basePath);
    console.log(`Saved ${avatar.name} avatar to ${savedPath}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
