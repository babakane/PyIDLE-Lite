import React, { useState } from 'react';
import { NotebookCell } from '../types';
import { Play, Plus, Trash2, ChevronUp, ChevronDown, BookOpen, Bug, RefreshCw } from 'lucide-react';
import { CodeEditor } from './CodeEditor';
import { cn } from '../lib/utils';

interface NotebookProps {
  cells: NotebookCell[];
  onUpdateCell: (id: string, code: string) => void;
  onRunCell: (id: string) => void;
  onAddCell: (index: number) => void;
  onRemoveCell: (id: string) => void;
  onInspectVariables?: () => Promise<any[]>;
}

export function Notebook({ cells, onUpdateCell, onRunCell, onAddCell, onRemoveCell, onInspectVariables }: NotebookProps) {
  const [variables, setVariables] = useState<any[]>([]);
  const [isInspecting, setIsInspecting] = useState(false);
  const [showInspector, setShowInspector] = useState(false);

  const handleInspect = async () => {
    if (!onInspectVariables) return;
    setIsInspecting(true);
    setShowInspector(true);
    try {
      const vars = await onInspectVariables();
      setVariables(vars);
    } catch (e) {
      console.error(e);
    } finally {
      setIsInspecting(false);
    }
  };

  return (
    <div className="flex-1 overflow-auto p-4 space-y-4 max-w-5xl mx-auto flex">
      <div className="flex-1 space-y-4">
        {cells.map((cell, index) => (
        <div key={cell.id} className="group relative bg-[#111] border border-[#2A2A2A] rounded overflow-hidden shadow-lg transition-colors hover:border-[#3A3A3A]">
          <div className="flex items-center justify-between px-3 py-1.5 bg-[#1A1A1A] border-b border-[#2A2A2A]">
             <div className="flex items-center gap-3">
               <div className="text-[10px] font-mono text-[#555] font-bold uppercase tracking-widest bg-[#222] px-1.5 py-0.5 rounded">
                Cell [{index + 1}]
               </div>
               {cell.status !== 'idle' && (
                 <span className={cn(
                   "text-[9px] font-mono uppercase font-bold px-1 rounded-sm",
                   cell.status === 'running' ? "text-blue-400 bg-blue-500/10 animate-pulse" :
                   cell.status === 'success' ? "text-green-500 bg-green-500/10" :
                   "text-red-500 bg-red-500/10"
                 )}>
                   {cell.status}
                 </span>
               )}
             </div>
            <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
              <button 
                onClick={() => onRunCell(cell.id)}
                className="p-1 px-2 hover:bg-[#2A2A2A] rounded text-green-500 flex items-center gap-1.5 transition-colors text-[10px] font-bold uppercase"
                title="Run Cell"
              >
                <Play size={10} fill="currentColor" /> RUN
              </button>
              <div className="h-3 w-px bg-[#2A2A2A] mx-1"></div>
              <button 
                onClick={() => onRemoveCell(cell.id)}
                className="p-1 hover:bg-[#2A2A2A] rounded text-[#444] hover:text-red-500 transition-colors"
              >
                <Trash2 size={12} />
              </button>
            </div>
          </div>

          <div className="p-1 bg-[#0D0D0D]">
            <CodeEditor 
              code={cell.code} 
              onChange={(code) => onUpdateCell(cell.id, code)} 
              language="python" 
            />
          </div>

          {cell.output && (
            <div className={cn(
              "p-3 font-mono text-[11px] border-t border-[#2A2A2A] bg-black/40 whitespace-pre-wrap leading-relaxed",
              cell.status === 'error' ? 'text-red-400' : 'text-[#A0A0A0]'
            )}>
              <span className="text-[#333] mr-2">OUT:</span>
              {cell.output}
            </div>
          )}

          <div className="absolute -bottom-2.5 left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-all z-10">
            <button 
              onClick={() => onAddCell(index + 1)}
              className="px-2 py-0.5 bg-[#1A1A1A] border border-[#2A2A2A] rounded hover:bg-[#2A2A2A] text-[9px] font-bold uppercase tracking-wider text-[#666] hover:text-white flex items-center gap-1 shadow-2xl"
            >
              <Plus size={10} /> Add Cell
            </button>
          </div>
        </div>
      ))}

      {cells.length === 0 && (
        <div className="flex flex-col items-center justify-center py-24 text-[#333] space-y-4">
          <BookOpen size={48} className="opacity-10" />
          <p className="text-xs uppercase tracking-widest font-bold">Notebook is empty</p>
          <button 
            onClick={() => onAddCell(0)}
            className="px-6 py-2 bg-[#1A1A1A] hover:bg-[#2A2A2A] text-zinc-400 rounded border border-[#2A2A2A] transition-all text-[10px] font-bold uppercase tracking-widest"
          >
            Create Initial Cell
          </button>
        </div>
      )}
      </div>

      {/* Floating Debug/Inspector Action */}
      <div className="fixed bottom-10 right-10 flex flex-col items-end gap-3 z-[100]">
        {showInspector && (
          <div className="w-64 bg-[#111] border border-[#2A2A2A] rounded-lg shadow-2xl overflow-hidden animate-in slide-in-from-right-5 fade-in duration-300">
             <div className="p-3 bg-[#1A1A1A] border-b border-[#2A2A2A] flex items-center justify-between">
                <h4 className="text-[10px] font-bold uppercase tracking-widest text-blue-400 flex items-center gap-2">
                   <Bug size={12} /> Variable Inspector
                </h4>
                <div className="flex items-center gap-2">
                   <button onClick={handleInspect} className={cn("text-[#555] hover:text-white transition-colors", isInspecting && "animate-spin")}>
                      <RefreshCw size={12} />
                   </button>
                   <button onClick={() => setShowInspector(false)} className="text-[#555] hover:text-white transition-colors">×</button>
                </div>
             </div>
             <div className="p-1 max-h-[400px] overflow-auto custom-scrollbar">
                {variables.length === 0 ? (
                  <div className="p-4 text-center text-[#333] text-[9px] uppercase font-bold tracking-[0.2em]">No Active Variables</div>
                ) : (
                  <table className="w-full text-left text-[11px] font-mono">
                    <thead className="text-[9px] uppercase text-[#444] border-b border-[#2A2A2A]">
                      <tr>
                        <th className="px-2 py-1">Name</th>
                        <th className="px-2 py-1">Val</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#2A2A2A]">
                      {variables.map((v, i) => (
                        <tr key={i} className="hover:bg-white/5">
                          <td className="px-2 py-1.5 text-blue-400 font-bold">{v.name}</td>
                          <td className="px-2 py-1.5 text-[#888] truncate max-w-[120px]" title={`${v.type}: ${v.value}`}>{v.value}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
             </div>
          </div>
        )}
        <button 
          onClick={handleInspect}
          className="w-12 h-12 bg-blue-600 hover:bg-blue-500 text-white rounded-full flex items-center justify-center shadow-2xl transition-all active:scale-95 group relative"
        >
          <Bug size={20} />
          <div className="absolute right-14 px-2 py-1 bg-black text-[10px] uppercase font-bold tracking-widest rounded border border-[#2A2A2A] opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none whitespace-nowrap">
            Debug Variables
          </div>
        </button>
      </div>
    </div>
  );
}
