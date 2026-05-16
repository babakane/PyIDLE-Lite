import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, Send, Bot, User, Loader2, Trash2, Zap, HelpCircle, Code } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { cn } from '../lib/utils';
import { GoogleGenAI } from '@google/genai';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

export function AIAssistant() {
  const [messages, setMessages] = useState<Message[]>([
    { role: 'assistant', content: "Hello! I'm your AI coding partner. I can help you write, debug, and explain Python code in PyIDE Lite. How can I assist you today?" }
  ]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isLoading]);

  useEffect(() => {
    const handleTrigger = (event: any) => {
      const { action, context } = event.detail;
      let prompt = '';
      if (action === 'explain') {
        prompt = `Explain this code in detail:\n\n\`\`\`python\n${context}\n\`\`\``;
      } else if (action === 'refactor') {
        prompt = `Refactor this code:\n\n\`\`\`python\n${context}\n\`\`\``;
      } else if (action === 'debug') {
        prompt = `I encountered an error:\n\n${context}\n\nPlease help me debug this.`;
      }
      
      if (prompt) {
        handleSend(undefined, prompt);
      }
    };

    window.addEventListener('AI_ASSISTANT_TRIGGER', handleTrigger);
    return () => window.removeEventListener('AI_ASSISTANT_TRIGGER', handleTrigger);
  }, []);

  const handleSend = async (e?: React.FormEvent, customMsg?: string) => {
    if (e) e.preventDefault();
    const finalMsg = customMsg || input;
    if (!finalMsg.trim() || isLoading) return;

    const userMessage = { role: 'user' as const, content: finalMsg };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) throw new Error('GEMINI_API_KEY is not configured');

      const genAI = new GoogleGenAI({ apiKey }) as any;
      const model = genAI.getGenerativeModel({ 
        model: "gemini-1.5-flash",
      });
      
      const chat = model.startChat({
        history: messages.map(m => ({
          role: m.role === 'user' ? 'user' : 'model',
          parts: [{ text: m.content }]
        }))
      });

      const result = await chat.sendMessage(finalMsg);
      const text = result.response.text();
      setMessages(prev => [...prev, { role: 'assistant', content: text }]);
    } catch (error) {
      setMessages(prev => [...prev, { role: 'assistant', content: "Sorry, I encountered an error. Please check your config and try again." }]);
    } finally {
      setIsLoading(false);
    }
  };

  const clearChat = () => {
    setMessages([{ role: 'assistant', content: "History purged. Ready for new instructions." }]);
  };

  return (
    <div className="flex-1 flex flex-col h-full bg-[#0D0D0D] overflow-hidden">
      {/* AI Context Header */}
      <div className="h-8 border-b border-[#2A2A2A] bg-[#111] flex items-center justify-between px-4 shrink-0">
        <div className="flex items-center gap-2 text-[9px] font-bold uppercase tracking-widest text-[#444]">
          <Bot size={10} className="text-blue-500" /> Neural Assistant 2.0 Web-Engine
        </div>
        <button onClick={clearChat} className="text-[#333] hover:text-red-500 transition-colors p-1" title="Clear History">
          <Trash2 size={12} />
        </button>
      </div>

      <div className="flex-1 overflow-auto p-4 space-y-6 custom-scrollbar" ref={scrollRef}>
        {messages.map((m, i) => (
          <div key={i} className={cn(
            "flex gap-3 max-w-[92%]",
            m.role === 'user' ? "ml-auto flex-row-reverse" : ""
          )}>
            <div className={cn(
              "w-6 h-6 rounded flex items-center justify-center shrink-0 shadow-lg text-[9px] font-bold uppercase",
              m.role === 'assistant' ? "bg-blue-600 text-white" : "bg-[#2A2A2A] text-[#A0A0A0]"
            )}>
              {m.role === 'assistant' ? "AI" : "ME"}
            </div>
            <div className={cn(
              "rounded px-3 py-2 text-[12px] leading-relaxed shadow-sm group relative",
              m.role === 'assistant' ? "bg-[#161616] border border-[#2A2A2A] text-[#E0E0E0]" : "bg-blue-600/10 border border-blue-500/20 text-blue-100"
            )}>
              <div className="markdown-body custom-markdown">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>{m.content}</ReactMarkdown>
              </div>
            </div>
          </div>
        ))}
        {isLoading && (
          <div className="flex gap-2 items-center text-[#444] text-[10px] font-bold uppercase tracking-widest ml-1 animate-pulse">
            <Loader2 className="animate-spin" size={12} />
            Synthesizing response...
          </div>
        )}
      </div>

      {/* Recommended Context Actions */}
      <div className="px-4 py-2 flex gap-2 overflow-x-auto no-scrollbar scroll-smooth bg-[#0a0a0a]">
         <ActionButton onClick={() => handleSend(undefined, "Explain the logic of my current code in detail.")} label="Explain" icon={<HelpCircle size={10}/>} />
         <ActionButton onClick={() => handleSend(undefined, "Refactor my code for better readability and PEP8 standards.")} label="Refactor" icon={<Zap size={10}/>} />
         <ActionButton onClick={() => handleSend(undefined, "Suggest some optimizations for performance.")} label="Optimize" icon={<Bot size={10}/>} />
      </div>

      <form onSubmit={handleSend} className="p-3 border-t border-[#2A2A2A] bg-[#141414]">
        <div className="relative group max-w-4xl mx-auto">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="PROMPT ASSISTANT..."
            className="w-full bg-[#0D0D0D] border border-[#2A2A2A] rounded px-4 py-3 text-xs text-[#E0E0E0] placeholder:text-[#333] focus:outline-none focus:border-blue-500/50 transition-all font-mono uppercase tracking-widest shadow-inner shadow-black"
          />
          <button 
            type="submit"
            disabled={isLoading || !input.trim()}
            className="absolute right-1.5 top-1/2 -translate-y-1/2 p-2 bg-blue-600 text-white hover:bg-blue-500 disabled:bg-[#1A1A1A] disabled:text-[#333] rounded transition-all shadow-lg active:scale-95"
          >
            {isLoading ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}
          </button>
        </div>
      </form>
      <style>{`
        .no-scrollbar::-webkit-scrollbar { display: none; }
        .no-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
        .custom-markdown pre { background: #0A0A0A !important; border: 1px solid #2A2A2A; padding: 1rem; border-radius: 4px; margin: 1rem 0; overflow-x: auto; }
        .custom-markdown code { font-family: 'JetBrains Mono', monospace; font-size: 11px; color: #60a5fa; }
        .custom-markdown p { margin: 0.5rem 0; }
        .custom-markdown ul { list-style: disc; margin-left: 1.5rem; }
      `}</style>
    </div>
  );
}

function ActionButton({ onClick, label, icon }: { onClick: () => void, label: string, icon: React.ReactNode }) {
  return (
    <button 
      onClick={onClick}
      className="shrink-0 flex items-center gap-1.5 px-3 py-1 bg-[#1A1A1A] border border-[#2A2A2A] hover:border-blue-500/30 text-[#666] hover:text-white rounded text-[9px] font-bold uppercase tracking-widest transition-all"
    >
      {icon} {label}
    </button>
  );
}
