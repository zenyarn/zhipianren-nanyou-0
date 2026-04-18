'use client';

import Image from 'next/image';
import { useRouter } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, Loader2, Send } from 'lucide-react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { getBoyfriendById, type Boyfriend, type BoyfriendStyle } from '@/lib/boyfriends';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  timestamp: string;
}

type ChatPageClientProps = {
  boyfriendId: BoyfriendStyle;
  initialConversationId: string | null;
  initialMessages: Message[];
};

export function ChatPageClient({
  boyfriendId,
  initialConversationId,
  initialMessages,
}: ChatPageClientProps) {
  const router = useRouter();
  const boyfriend = getBoyfriendById(boyfriendId);

  const [messages, setMessages] = useState<Message[]>(initialMessages);
  const [conversationId, setConversationId] = useState<string | null>(initialConversationId);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  if (!boyfriend) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <p>男友不存在</p>
      </div>
    );
  }

  const shouldGenerateImage = (content: string): boolean => {
    const strongKeywords = ['照片', '图片', '自拍', '给你看', '发给你', '拍个'];
    const weakKeywords = ['今天', '刚', '正在', '看'];

    if (strongKeywords.some((keyword) => content.includes(keyword))) {
      return true;
    }

    if (weakKeywords.some((keyword) => content.includes(keyword))) {
      return Math.random() > 0.5;
    }

    return false;
  };

  const generateImagePrompt = (currentBoyfriend: Boyfriend, context: string): string => {
    const scenes = [
      '在办公室工作，穿着白衬衫，认真专注的样子',
      '在健身房运动，穿着运动服，汗水和肌肉线条',
      '在家里做饭，穿着休闲装，温馨的厨房场景',
      '在咖啡厅喝咖啡，看着窗外，若有所思',
      '在公园散步，阳光洒在脸上，微笑着',
      '在网吧打游戏，专注的表情，电竞氛围',
      '在书店看书，文质彬彬，知性气质',
      '在阳台上，晚上，看着夜景，浪漫氛围',
      '在工作间隙，对着镜头自拍，温暖笑容',
      '在户外运动，阳光帅气，活力满满',
    ];

    const randomScene = scenes[Math.floor(Math.random() * scenes.length)];
    return `${currentBoyfriend.name}，${currentBoyfriend.style}风格，${randomScene}。聊天语境：${context}`;
  };

  const generateImage = async (
    currentBoyfriend: Boyfriend,
    context: string,
    assistantMessageId: string
  ): Promise<string | null> => {
    try {
      if (!conversationId) {
        return null;
      }

      setIsGeneratingImage(true);
      const prompt = generateImagePrompt(currentBoyfriend, context);

      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          boyfriendName: currentBoyfriend.name,
          boyfriendId: currentBoyfriend.id,
          conversationId,
          messageId: assistantMessageId,
        }),
      });

      if (response.status === 401) {
        router.replace(`/login?redirect=${encodeURIComponent(`/chat/${boyfriendId}`)}`);
        return null;
      }

      const data = await response.json();
      return data.success ? data.imageUrl : null;
    } catch (error) {
      console.error('Image generation error:', error);
      return null;
    } finally {
      setIsGeneratingImage(false);
    }
  };

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boyfriendId,
          conversationId,
          message: userMessage.content,
        }),
      });

      if (response.status === 401) {
        router.replace(`/login?redirect=${encodeURIComponent(`/chat/${boyfriendId}`)}`);
        return;
      }

      if (!response.ok) {
        throw new Error('Chat API failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No reader available');
      }

      const aiMessageId = `assistant-${Date.now() + 1}`;
      let fullContent = '';
      let persistedAssistantMessageId: string | null = null;

      setMessages((prev) => [
        ...prev,
        {
          id: aiMessageId,
          role: 'assistant',
          content: '',
          timestamp: new Date().toISOString(),
        },
      ]);

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;

          const data = line.slice(6);
          if (data === '[DONE]') continue;

          const parsed = JSON.parse(data);

          if (parsed.type === 'content' && parsed.content) {
            fullContent += parsed.content;
            setMessages((prev) =>
              prev.map((msg) =>
                msg.id === aiMessageId ? { ...msg, content: fullContent } : msg
              )
            );
          } else if (parsed.type === 'meta') {
            if (parsed.conversationId) {
              setConversationId(parsed.conversationId);
            }

            if (parsed.assistantMessageId) {
              persistedAssistantMessageId = parsed.assistantMessageId;
              setMessages((prev) =>
                prev.map((msg) =>
                  msg.id === aiMessageId ? { ...msg, id: parsed.assistantMessageId } : msg
                )
              );
            }
          } else if (parsed.error) {
            throw new Error(parsed.error);
          }
        }
      }

      const currentAssistantMessageId = persistedAssistantMessageId ?? aiMessageId;

      if (fullContent && shouldGenerateImage(fullContent)) {
        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === currentAssistantMessageId
              ? { ...msg, content: `${fullContent}\n\n📷 正在生成照片...` }
              : msg
          )
        );

        const imageUrl = persistedAssistantMessageId
          ? await generateImage(boyfriend, fullContent, persistedAssistantMessageId)
          : null;

        setMessages((prev) =>
          prev.map((msg) =>
            msg.id === currentAssistantMessageId
              ? { ...msg, content: fullContent, imageUrl: imageUrl || undefined }
              : msg
          )
        );
      }
    } catch (error) {
      console.error('Send message error:', error);
      setMessages((prev) => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: '抱歉，我好像走神了，能再说一遍吗？',
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-gray-900 flex flex-col">
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-b border-pink-200 dark:border-pink-800 px-4 py-3 flex items-center gap-4 sticky top-0 z-10">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => router.push('/')}
          className="hover:bg-pink-100 dark:hover:bg-pink-900"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>

        <div className="flex items-center gap-3 flex-1">
          <div className="w-10 h-10 rounded-full overflow-hidden ring-2 ring-white/80 dark:ring-gray-700/80 shadow-sm">
            <Image
              src={boyfriend.avatar}
              alt={`${boyfriend.name}头像`}
              width={40}
              height={40}
              className="w-full h-full object-cover"
            />
          </div>
          <div>
            <h2 className="font-semibold text-gray-800 dark:text-gray-100">{boyfriend.name}</h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">{boyfriend.style}</p>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
          >
            {message.role === 'assistant' ? (
              <Avatar className="w-8 h-8">
                <AvatarImage src={boyfriend.avatar} alt={`${boyfriend.name}头像`} className="object-cover" />
                <AvatarFallback className="bg-gradient-to-br from-pink-200 to-purple-200 dark:from-pink-600 dark:to-purple-600 text-xs text-white">
                  {boyfriend.name.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
            ) : null}

            <div
              className={`max-w-[70%] ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100'
              } rounded-2xl px-4 py-2 shadow-sm`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>

              {message.imageUrl ? (
                <div className="mt-2">
                  <img
                    src={message.imageUrl}
                    alt="男友照片"
                    className="rounded-lg max-w-full h-auto"
                    style={{ maxHeight: '300px' }}
                  />
                </div>
              ) : null}
            </div>

            {message.role === 'user' ? (
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-gradient-to-br from-blue-200 to-green-200 dark:from-blue-600 dark:to-green-600">
                  我
                </AvatarFallback>
              </Avatar>
            ) : null}
          </div>
        ))}

        {isLoading && messages[messages.length - 1]?.role === 'user' ? (
          <div className="flex gap-3 justify-start">
            <Avatar className="w-8 h-8">
              <AvatarImage src={boyfriend.avatar} alt={`${boyfriend.name}头像`} className="object-cover" />
              <AvatarFallback className="bg-gradient-to-br from-pink-200 to-purple-200 dark:from-pink-600 dark:to-purple-600 text-xs text-white">
                {boyfriend.name.slice(0, 1)}
              </AvatarFallback>
            </Avatar>
            <div className="bg-white dark:bg-gray-800 rounded-2xl px-4 py-2 shadow-sm">
              <Loader2 className="h-4 w-4 animate-spin text-pink-500" />
            </div>
          </div>
        ) : null}

        <div ref={messagesEndRef} />
      </div>

      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-t border-pink-200 dark:border-pink-800 px-4 py-3">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                void sendMessage();
              }
            }}
            placeholder="说点什么..."
            className="flex-1 rounded-full border-pink-200 dark:border-pink-800 focus:border-pink-400 dark:focus:border-pink-600"
            disabled={isLoading || isGeneratingImage}
          />
          <Button
            onClick={() => void sendMessage()}
            disabled={!input.trim() || isLoading || isGeneratingImage}
            className="rounded-full bg-gradient-to-r from-pink-500 to-purple-500 hover:from-pink-600 hover:to-purple-600 text-white"
          >
            {isLoading || isGeneratingImage ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
