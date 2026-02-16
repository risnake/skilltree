import { useState, useRef, useEffect } from 'react';
import { useChatHistory, useSendChat, useClearChat } from '../../hooks/useSkillTree';
import { getMasteryColor, getMasteryName } from '../../lib/mastery';
import type { ChatMessage, ChatAction } from '../../api/client';

function ActionCard({ action }: { action: ChatAction }) {
  if (action.type !== 'log_learning_session') return null;

  const data = action.data as Record<string, any>;
  const xpEarned = data.xp_result?.totalXP ?? data.xp_result?.xp_earned ?? 0;
  const skillName = data.skill?.name ?? '';
  const masteryLevel = data.skill?.mastery_level ?? 0;
  const categoryName = data.skill?.category_name ?? '';
  const achievements = data.new_achievements ?? [];

  return (
    <div className="mt-3 rounded-lg bg-slate-800/80 border border-slate-600/50 p-4 space-y-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-400">{categoryName}</span>
          <span className="text-sm font-semibold text-slate-100">{skillName}</span>
        </div>
        <span
          className="text-xs px-2 py-0.5 rounded-full font-medium"
          style={{
            backgroundColor: getMasteryColor(masteryLevel) + '22',
            color: getMasteryColor(masteryLevel),
          }}
        >
          {getMasteryName(masteryLevel)}
        </span>
      </div>

      <div className="flex items-center justify-center">
        <span className="text-2xl font-bold text-amber-400 animate-xp-glow">
          +{xpEarned} XP
        </span>
      </div>

      {achievements.length > 0 && (
        <div className="space-y-1.5 pt-2 border-t border-slate-700/50">
          {achievements.map((ach: any) => (
            <div key={ach.id} className="flex items-center gap-2 text-sm">
              <span>{ach.icon}</span>
              <span className="text-indigo-300 font-medium">{ach.name}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function parseActions(metadata: string): ChatAction[] {
  try {
    const parsed = JSON.parse(metadata);
    return parsed.actions ?? [];
  } catch {
    return [];
  }
}

function MessageBubble({ message }: { message: ChatMessage }) {
  const isUser = message.role === 'user';
  const actions = isUser ? [] : parseActions(message.metadata);

  return (
    <div className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}>
      <div
        className={`max-w-[80%] rounded-2xl px-4 py-3 ${
          isUser
            ? 'bg-indigo-600/80 text-white rounded-br-md'
            : 'bg-slate-700/70 text-slate-100 rounded-bl-md'
        }`}
      >
        <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
        {actions.map((action, i) => (
          <ActionCard key={i} action={action} />
        ))}
        <p className={`text-[10px] mt-1.5 ${isUser ? 'text-indigo-300/60' : 'text-slate-500'}`}>
          {new Date(message.created_at).toLocaleTimeString(undefined, {
            hour: 'numeric',
            minute: '2-digit',
          })}
        </p>
      </div>
    </div>
  );
}

function TypingIndicator() {
  return (
    <div className="flex justify-start">
      <div className="bg-slate-700/70 rounded-2xl rounded-bl-md px-4 py-3">
        <div className="flex gap-1.5">
          <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '0ms' }} />
          <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '150ms' }} />
          <span className="w-2 h-2 rounded-full bg-slate-400 animate-bounce" style={{ animationDelay: '300ms' }} />
        </div>
      </div>
    </div>
  );
}

function WelcomeMessage() {
  return (
    <div className="flex flex-col items-center justify-center h-full text-center px-6 space-y-4">
      <div className="text-5xl">&#x1F333;</div>
      <h2 className="text-xl font-bold text-slate-100">Welcome to Skill Tree</h2>
      <p className="text-sm text-slate-400 max-w-md">
        Tell me what you learned today and I'll track your progress. Try something like:
      </p>
      <div className="space-y-2 text-sm text-slate-300">
        <p className="bg-slate-800/60 rounded-lg px-4 py-2 border border-slate-700/50">
          "I studied React hooks for 45 minutes"
        </p>
        <p className="bg-slate-800/60 rounded-lg px-4 py-2 border border-slate-700/50">
          "Practiced TypeScript generics, it was challenging"
        </p>
        <p className="bg-slate-800/60 rounded-lg px-4 py-2 border border-slate-700/50">
          "How am I doing overall?"
        </p>
      </div>
    </div>
  );
}

function ApiKeyBanner() {
  return (
    <div className="mx-4 mt-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/30 text-center">
      <p className="text-sm text-amber-300 font-medium">OpenRouter API key not configured</p>
      <p className="text-xs text-amber-400/70 mt-1">
        Add your OPENROUTER_API_KEY to the .env file to enable AI chat
      </p>
    </div>
  );
}

export function LogPage() {
  const [input, setInput] = useState('');
  const [showApiError, setShowApiError] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const { data: messages, isLoading } = useChatHistory();
  const sendMutation = useSendChat();
  const clearMutation = useClearChat();

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, sendMutation.isPending]);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim() || sendMutation.isPending) return;

    const message = input.trim();
    setInput('');
    setShowApiError(false);

    sendMutation.mutate(message, {
      onError: (error: Error) => {
        if (error.message.includes('503')) {
          setShowApiError(true);
        }
      },
    });
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit(e);
    }
  }

  const hasMessages = messages && messages.length > 0;

  return (
    <div className="flex flex-col h-[calc(100vh-3rem)] max-w-3xl mx-auto">
      {/* Header */}
      <div className="flex items-center justify-between px-1 py-3 border-b border-slate-700/50">
        <div>
          <h2 className="text-lg font-bold text-slate-100">Chat</h2>
          <p className="text-xs text-slate-400">Log your learning sessions with AI</p>
        </div>
        {hasMessages && (
          <button
            onClick={() => clearMutation.mutate()}
            disabled={clearMutation.isPending}
            className="text-xs text-slate-500 hover:text-slate-300 transition-colors px-2 py-1"
          >
            Clear history
          </button>
        )}
      </div>

      {showApiError && <ApiKeyBanner />}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-1 py-4">
        {isLoading ? (
          <div className="flex items-center justify-center h-full">
            <div className="text-slate-500 text-sm">Loading...</div>
          </div>
        ) : !hasMessages ? (
          <WelcomeMessage />
        ) : (
          <div className="space-y-4">
            {messages!.map((msg) => (
              <MessageBubble key={msg.id} message={msg} />
            ))}
            {sendMutation.isPending && <TypingIndicator />}
            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Input */}
      <form onSubmit={handleSubmit} className="px-1 py-3 border-t border-slate-700/50">
        <div className="flex items-end gap-2">
          <div className="flex-1 bg-slate-800 border border-slate-700 rounded-xl px-4 py-3 focus-within:border-indigo-500/50 transition-colors">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="What did you learn today?"
              className="w-full bg-transparent text-slate-100 placeholder-slate-500 resize-none outline-none text-sm leading-relaxed"
              rows={1}
              disabled={sendMutation.isPending}
            />
          </div>
          <button
            type="submit"
            disabled={!input.trim() || sendMutation.isPending}
            className="p-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white transition-all duration-200 disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8" />
            </svg>
          </button>
        </div>
        {sendMutation.error && !showApiError && (
          <p className="text-xs text-red-400 mt-2 px-1">
            {(sendMutation.error as Error).message}
          </p>
        )}
      </form>
    </div>
  );
}
