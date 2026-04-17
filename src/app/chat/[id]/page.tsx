'use client';

import Image from 'next/image';
import { useParams, useRouter } from 'next/navigation';
import { useState, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { ArrowLeft, Send, Loader2 } from 'lucide-react';
import { getBoyfriendById, BoyfriendStyle, Boyfriend } from '@/lib/boyfriends';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string;
  timestamp: Date;
}

export default function ChatPage() {
  const params = useParams();
  const router = useRouter();
  const boyfriendId = params.id as BoyfriendStyle;
  const boyfriend = getBoyfriendById(boyfriendId);

  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isGeneratingImage, setIsGeneratingImage] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // 初始化欢迎消息
  useEffect(() => {
    if (boyfriend) {
      setMessages([
        {
          id: '1',
          role: 'assistant',
          content: boyfriend.greeting,
          timestamp: new Date(),
        },
      ]);
    }
  }, [boyfriend]);

  // 自动滚动到底部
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

  // 判断是否需要生成图片
  const shouldGenerateImage = (content: string): boolean => {
    // 强关键词：明确提到照片/图片
    const strongKeywords = ['照片', '图片', '自拍', '给你看', '发给你', '拍个'];
    // 弱关键词：可能需要配图
    const weakKeywords = ['今天', '刚', '正在', '看'];
    
    // 如果包含强关键词，必定生成图片
    if (strongKeywords.some(keyword => content.includes(keyword))) {
      return true;
    }
    
    // 如果包含弱关键词，50%概率生成图片
    if (weakKeywords.some(keyword => content.includes(keyword))) {
      return Math.random() > 0.5;
    }
    
    return false;
  };

  // 生成图片提示词
  const generateImagePrompt = (boyfriend: Boyfriend, context: string): string => {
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
    return `${boyfriend.name}，${boyfriend.style}风格，${randomScene}`;
  };

  // 生成图片
  const generateImage = async (boyfriend: Boyfriend, context: string): Promise<string | null> => {
    try {
      setIsGeneratingImage(true);
      const prompt = generateImagePrompt(boyfriend, context);
      
      const response = await fetch('/api/generate-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt,
          boyfriendName: boyfriend.name,
        }),
      });

      const data = await response.json();
      return data.success ? data.imageUrl : null;
    } catch (error) {
      console.error('Image generation error:', error);
      return null;
    } finally {
      setIsGeneratingImage(false);
    }
  };

  // 发送消息
  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = {
      id: Date.now().toString(),
      role: 'user',
      content: input.trim(),
      timestamp: new Date(),
    };

    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      // 构建历史消息
      const chatHistory = messages.map(msg => ({
        role: msg.role,
        content: msg.content,
      }));

      // 调用聊天API（流式）
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          boyfriendId,
          messages: [...chatHistory, { role: 'user', content: userMessage.content }],
        }),
      });

      if (!response.ok) {
        throw new Error('Chat API failed');
      }

      const reader = response.body?.getReader();
      const decoder = new TextDecoder();

      if (!reader) {
        throw new Error('No reader available');
      }

      // 创建空的AI消息
      const aiMessageId = (Date.now() + 1).toString();
      let fullContent = '';

      setMessages(prev => [
        ...prev,
        {
          id: aiMessageId,
          role: 'assistant',
          content: '',
          timestamp: new Date(),
        },
      ]);

      // 读取流式数据
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value, { stream: true });
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const data = line.slice(6);
            if (data === '[DONE]') continue;

            try {
              const parsed = JSON.parse(data);
              if (parsed.content) {
                fullContent += parsed.content;
                setMessages(prev =>
                  prev.map(msg =>
                    msg.id === aiMessageId
                      ? { ...msg, content: fullContent }
                      : msg
                  )
                );
              }
            } catch (e) {
              // 忽略解析错误
            }
          }
        }
      }

      // 判断是否需要生成图片
      if (fullContent && shouldGenerateImage(fullContent)) {
        // 先显示生成提示
        setMessages(prev =>
          prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, content: fullContent + '\n\n📷 正在生成照片...' }
              : msg
          )
        );
        
        const imageUrl = await generateImage(boyfriend, fullContent);
        
        // 生成完成后，移除提示并添加图片
        setMessages(prev =>
          prev.map(msg =>
            msg.id === aiMessageId
              ? { ...msg, content: fullContent, imageUrl: imageUrl || undefined }
              : msg
          )
        );
      }

    } catch (error) {
      console.error('Send message error:', error);
      setMessages(prev => [
        ...prev,
        {
          id: Date.now().toString(),
          role: 'assistant',
          content: '抱歉，我好像走神了，能再说一遍吗？',
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-pink-50 via-purple-50 to-blue-50 dark:from-gray-900 dark:via-purple-900/20 dark:to-gray-900 flex flex-col">
      {/* 顶部栏 */}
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
            <h2 className="font-semibold text-gray-800 dark:text-gray-100">
              {boyfriend.name}
            </h2>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              {boyfriend.style}
            </p>
          </div>
        </div>
      </div>

      {/* 消息列表 */}
      <div className="flex-1 overflow-y-auto px-4 py-6 space-y-4">
        {messages.map((message) => (
          <div
            key={message.id}
            className={`flex gap-3 ${
              message.role === 'user' ? 'justify-end' : 'justify-start'
            }`}
          >
            {message.role === 'assistant' && (
              <Avatar className="w-8 h-8">
                <AvatarImage src={boyfriend.avatar} alt={`${boyfriend.name}头像`} className="object-cover" />
                <AvatarFallback className="bg-gradient-to-br from-pink-200 to-purple-200 dark:from-pink-600 dark:to-purple-600 text-xs text-white">
                  {boyfriend.name.slice(0, 1)}
                </AvatarFallback>
              </Avatar>
            )}

            <div
              className={`max-w-[70%] ${
                message.role === 'user'
                  ? 'bg-gradient-to-r from-pink-500 to-purple-500 text-white'
                  : 'bg-white dark:bg-gray-800 text-gray-800 dark:text-gray-100'
              } rounded-2xl px-4 py-2 shadow-sm`}
            >
              <p className="text-sm whitespace-pre-wrap">{message.content}</p>
              
              {/* 图片 */}
              {message.imageUrl && (
                <div className="mt-2">
                  <img
                    src={message.imageUrl}
                    alt="男友照片"
                    className="rounded-lg max-w-full h-auto"
                    style={{ maxHeight: '300px' }}
                  />
                </div>
              )}
            </div>

            {message.role === 'user' && (
              <Avatar className="w-8 h-8">
                <AvatarFallback className="bg-gradient-to-br from-blue-200 to-green-200 dark:from-blue-600 dark:to-green-600">
                  我
                </AvatarFallback>
              </Avatar>
            )}
          </div>
        ))}
        
        {isLoading && messages[messages.length - 1]?.role === 'user' && (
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
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* 输入区域 */}
      <div className="bg-white/80 dark:bg-gray-800/80 backdrop-blur-sm border-t border-pink-200 dark:border-pink-800 px-4 py-3">
        <div className="flex gap-2 max-w-4xl mx-auto">
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
            placeholder="说点什么..."
            className="flex-1 rounded-full border-pink-200 dark:border-pink-800 focus:border-pink-400 dark:focus:border-pink-600"
            disabled={isLoading || isGeneratingImage}
          />
          <Button
            onClick={sendMessage}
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
