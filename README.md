# 纸片人男友 💕

一个基于 AI 的虚拟男友聊天应用，提供四种不同风格的男友供选择，支持实时对话和智能图片生成。

## 功能特点

### 🎭 四种男友风格

1. **顾寒 - 高冷总裁** (27岁)
   - 外表冷漠，内心炙热
   - 说话简短直接，不喜欢废话
   - 关键时刻展现温柔一面

2. **林晨 - 阳光暖男** (26岁)
   - 温柔体贴，事无巨细都会关心
   - 喜欢做饭和运动
   - 总能察觉到对方的情绪变化

3. **江小白 - 小奶狗** (22岁)
   - 可爱黏人，喜欢撒娇
   - 充满活力和热情
   - 会分享很多日常小事

4. **秦烈 - 霸道总裁** (29岁)
   - 强势霸道，占有欲强
   - 说话喜欢用命令的口吻
   - 表面冷淡，实际很在意你

### 💬 智能对话

- **流式输出**：实时显示AI回复，打字机效果
- **角色扮演**：每个男友都有独特的人设和说话风格
- **口语化对话**：真实IM聊天体验，避免长篇大论

### 📷 智能图片生成

- AI 会根据对话内容自动判断是否需要发送照片
- 支持多种场景：工作、运动、生活、娱乐等
- 图片风格符合男友人设

## 技术栈

- **框架**: Next.js 16 (App Router)
- **UI**: React 19 + TailwindCSS
- **组件**: shadcn/ui
- **AI**: 
  - LLM (doubao-seed-1-8-251228) - 对话生成
  - Image Generation - 图片生成
- **包管理**: pnpm

## 项目结构

```
src/
├── app/
│   ├── api/
│   │   ├── chat/route.ts          # 聊天API（流式输出）
│   │   └── generate-image/route.ts # 图片生成API
│   ├── chat/[id]/page.tsx         # 聊天页面
│   ├── page.tsx                   # 首页（男友选择）
│   └── layout.tsx                 # 根布局
└── lib/
    └── boyfriends.ts              # 男友数据定义
```

## 使用方法

1. 访问首页，选择你喜欢的男友风格
2. 点击"选择"按钮进入聊天界面
3. 开始与AI男友聊天
4. AI会在适当的时候发送照片

## API 接口

### 聊天接口

```typescript
POST /api/chat
Body: {
  boyfriendId: 'cool' | 'warm' | 'puppy' | 'bossy',
  messages: Array<{ role: 'user' | 'assistant', content: string }>
}
Response: Server-Sent Events (SSE) 流式数据
```

### 图片生成接口

```typescript
POST /api/generate-image
Body: {
  prompt: string,
  boyfriendName?: string
}
Response: {
  success: boolean,
  imageUrl?: string,
  error?: string
}
```

## 开发

```bash
# 安装依赖
pnpm install

# 启动开发服务器
pnpm dev

# 构建生产版本
pnpm build

# 启动生产服务器
pnpm start
```

## 注意事项

- 本应用仅供娱乐，AI 生成的内容不代表真实人物
- 不支持 NSFW 内容
- 对话内容不做持久化存储
- 图片生成功能基于 AI，可能与预期有差异

## 许可证

MIT
