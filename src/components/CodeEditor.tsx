import React, { useState, useEffect, useRef } from 'react';
import Editor from 'react-simple-code-editor';
// @ts-ignore
import { highlight, languages } from 'prismjs';
import 'prismjs/components/prism-python';
import 'prismjs/components/prism-markdown';
import './Editor.css';
import { Sparkles, Loader2, Check } from 'lucide-react';
import { aiService as ai } from '../services/aiService';

interface CodeEditorProps {
  code: string;
  onChange: (code: string) => void;
  language: 'python' | 'markdown' | 'text';
}

export function CodeEditor({ code, onChange, language }: CodeEditorProps) {
  const [suggestion, setSuggestion] = useState<string | null>(null);
  const [isSuggesting, setIsSuggesting] = useState(false);
  const timeoutRef = useRef<NodeJS.Timeout | null>(null);

  const prismLanguage = language === 'python' ? languages.python : 
                        language === 'markdown' ? languages.markdown : 
                        languages.plaintext;

  useEffect(() => {
    if (language !== 'python') return;
    if (timeoutRef.current) clearTimeout(timeoutRef.current);
    
    if (code.length < 10) return; // Don't suggest for too little code

    timeoutRef.current = setTimeout(async () => {
      setIsSuggesting(true);
      try {
        const result = await ai.complete(code);
        // Clean result to remove markdown code blocks if any
        const cleaned = result.replace(/```python\n|```/g, '').trim();
        if (cleaned && cleaned.length > 0) {
          setSuggestion(cleaned);
        }
      } catch (e) {
        console.error('Completion error:', e);
      } finally {
        setIsSuggesting(false);
      }
    }, 2000); // 2 second pause

    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [code, language]);

  const acceptSuggestion = () => {
    if (suggestion) {
      onChange(code + (code.endsWith('\n') ? '' : '\n') + suggestion);
      setSuggestion(null);
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-zinc-900 font-mono text-sm relative">
      <Editor
        value={code}
        onValueChange={(newCode) => {
          onChange(newCode);
          setSuggestion(null); // Clear suggestion on type
        }}
        highlight={code => highlight(code, prismLanguage, language)}
        padding={20}
        style={{
          fontFamily: '"JetBrains Mono", "Fira Code", monospace',
          minHeight: '100%',
        }}
        className="editor-textarea"
      />
      
      {isSuggesting && (
        <div className="absolute bottom-4 right-4 flex items-center gap-2 bg-zinc-800/80 border border-[#2A2A2A] rounded-full px-3 py-1.5 text-[10px] font-bold text-blue-400 animate-pulse backdrop-blur-sm z-10">
          <Loader2 size={12} className="animate-spin" /> Analyzing Context...
        </div>
      )}

      {suggestion && !isSuggesting && (
        <div className="absolute bottom-4 right-4 max-w-sm bg-[#111] border border-blue-500/30 rounded-lg shadow-2xl z-20 overflow-hidden animate-in fade-in slide-in-from-bottom-2">
          <div className="bg-blue-600/10 border-b border-blue-500/20 px-3 py-1.5 flex items-center justify-between">
            <span className="text-[9px] font-bold uppercase tracking-widest text-blue-400 flex items-center gap-1.5">
              <Sparkles size={10} /> AI Suggestion
            </span>
            <button onClick={() => setSuggestion(null)} className="text-[#444] hover:text-white transition-colors">×</button>
          </div>
          <div className="p-3 text-[11px] font-mono whitespace-pre text-[#A0A0A0] max-h-32 overflow-auto">
            {suggestion}
          </div>
          <button 
            onClick={acceptSuggestion}
            className="w-full py-2 bg-blue-600 hover:bg-blue-500 text-white text-[10px] font-bold uppercase tracking-widest flex items-center justify-center gap-2 transition-all"
          >
            <Check size={12} /> Accept Completion
          </button>
        </div>
      )}
    </div>
  );
}
