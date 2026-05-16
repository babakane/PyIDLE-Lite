import React, { useState, useCallback, useEffect } from 'react';
import { 
  Code, 
  BookOpen, 
  Package as PackageIcon, 
  Sparkles, 
  Play, 
  Terminal, 
  Loader2,
  Settings,
  Shield,
  Menu,
  Files as FilesIcon,
  Github,
  Zap,
  HelpCircle,
  Wand2,
  GitBranch
} from 'lucide-react';
import { usePython } from './hooks/usePython';
import { useFiles } from './hooks/useFiles';
import { CodeEditor } from './components/CodeEditor';
import { Notebook } from './components/Notebook';
import { PackageManager } from './components/PackageManager';
import { AIAssistant } from './components/AIAssistant';
import { GitManager } from './components/GitManager';
import { FileSystem } from './components/FileSystem';
import { AppTab, NotebookCell } from './types';
import { cn } from './lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('ide');
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');
  const { isReady, isLoading: isPyLoading, error: pyError, runCode, installPackage, getVariables } = usePython();
  const { nodes, files, activeFileId, activeFile, setActiveFileId, updateFile, createNode, deleteNode, moveNode } = useFiles();
  
  // Notebook state
  const [notebookCells, setNotebookCells] = useState<NotebookCell[]>([
    { id: 'cell-1', code: 'import math\n\nx = 10\ny = 20\nz = x + y\nprint(f"Result: {z}")', output: '', status: 'idle' }
  ]);

  // IDE Execution state
  const [lastOutput, setLastOutput] = useState<string>('');
  const [isExecuting, setIsExecuting] = useState(false);
  const [missingPackage, setMissingPackage] = useState<{pkg: string, source: 'ide' | 'notebook', cellId?: string} | null>(null);
  const [isInstalling, setIsInstalling] = useState(false);

  const handleAiAction = async (action: 'explain' | 'refactor' | 'debug', context?: string) => {
    if (!activeFile && !context) return;
    setActiveTab('ai');
    
    // Dispatch an event that the AI Assistant component can listen to
    window.dispatchEvent(new CustomEvent('AI_ASSISTANT_TRIGGER', { 
      detail: { action, context: context || activeFile?.content } 
    }));
  };

  const handleRunIDE = async () => {
    if (!activeFile || activeFile.type !== 'python' || isExecuting) return;
    
    setIsExecuting(true);
    setLastOutput('Running...');
    setMissingPackage(null);
    
    const result = await runCode(activeFile.content);
    
    if (result.success) {
      setLastOutput(result.output || 'Code executed successfully (no output).');
    } else {
      setLastOutput(`Error: ${result.error}`);
      const match = result.error?.match(/ModuleNotFoundError: No module named '([^']+)'/);
      if (match) {
        setMissingPackage({ pkg: match[1], source: 'ide' });
      }
      
      // Automatically prompt AI for debugging help for any error (including ModuleNotFoundError)
      handleAiAction('debug', `Execution Error: ${result.error}\n\nCode context from ${activeFile.name}:\n${activeFile.content}`);
    }
    setIsExecuting(false);
  };

  const handleInstallMissing = async () => {
    if (!missingPackage) return;
    setIsInstalling(true);
    const pkg = missingPackage.pkg;
    
    if (missingPackage.source === 'ide') {
      setLastOutput(`Installing ${pkg}...`);
    } else if (missingPackage.cellId) {
      setNotebookCells(prev => prev.map(c => c.id === missingPackage.cellId ? { ...c, output: `Installing ${pkg}...` } : c));
    }
    
    const result = await installPackage(pkg);
    if (result?.success) {
      const msg = `Successfully installed ${pkg}. Re-running code...`;
      if (missingPackage.source === 'ide') setLastOutput(msg);
      
      const source = missingPackage.source;
      const cellId = missingPackage.cellId;
      
      setMissingPackage(null);
      setIsInstalling(false);
      
      // Auto-rerun
      if (source === 'ide' && activeTab === 'ide') {
        handleRunIDE();
      } else if (source === 'notebook' && cellId) {
        handleRunCell(cellId);
      }
    } else {
      const msg = `Failed to install ${pkg}: ${result?.error}`;
      if (missingPackage.source === 'ide') setLastOutput(msg);
      else if (missingPackage.source === 'notebook' && missingPackage.cellId) {
        const cId = missingPackage.cellId;
        setNotebookCells(prev => prev.map(c => c.id === cId ? { ...c, status: 'error', output: msg } : c));
      }
      setIsInstalling(false);
    }
  };

  const handleRunCell = async (id: string) => {
    const cell = notebookCells.find(c => c.id === id);
    if (!cell) return;

    setNotebookCells(prev => prev.map(c => c.id === id ? { ...c, status: 'running', output: 'Executing...' } : c));
    
    const result = await runCode(cell.code);
    
    const match = result.error?.match(/ModuleNotFoundError: No module named '([^']+)'/);
    
    setNotebookCells(prev => prev.map(c => c.id === id ? { 
      ...c, 
      status: result.success ? 'success' : 'error', 
      output: result.success ? (result.output || 'Success (no output)') : `Error: ${result.error}`
    } : c));

    if (!result.success) {
      const match = result.error?.match(/ModuleNotFoundError: No module named '([^']+)'/);
      if (match) {
        setMissingPackage({ pkg: match[1], source: 'notebook', cellId: id });
      }
      
      // Automatically prompt AI for debugging help
      handleAiAction('debug', `Notebook cell #${id} execution error: ${result.error}\n\nCell Code:\n${cell.code}`);
    }
  };

  const addNotebookCell = (index: number) => {
    const newCell: NotebookCell = {
      id: `cell-${Date.now()}`,
      code: '',
      output: '',
      status: 'idle'
    };
    const updated = [...notebookCells];
    updated.splice(index, 0, newCell);
    setNotebookCells(updated);
  };

  if (isPyLoading) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-400 space-y-6">
        <div className="relative">
          <Loader2 className="animate-spin text-blue-500" size={48} />
          <div className="absolute inset-0 blur-xl bg-blue-500/20 animate-pulse"></div>
        </div>
        <div className="text-center space-y-2">
          <h1 className="text-xl font-medium text-white">Initializing Python Engine</h1>
          <p className="text-sm opacity-60">Loading WebAssembly runtime and libraries...</p>
        </div>
      </div>
    );
  }

  if (pyError) {
    return (
      <div className="h-screen w-screen flex flex-col items-center justify-center bg-zinc-950 text-zinc-400 p-8 text-center space-y-4">
        <Shield className="text-red-500 mb-4" size={56} />
        <h1 className="text-2xl font-bold text-white">Execution Engine Failed</h1>
        <p className="text-red-400/80 max-w-md">{pyError}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-white rounded-lg transition-all"
        >
          Retry Connection
        </button>
      </div>
    );
  }

  return (
    <div className="h-screen w-screen flex flex-col bg-[#0D0D0D] text-[#E0E0E0] font-sans overflow-hidden selection:bg-blue-500/30">
      {/* Top Header */}
      <header className="h-10 border-b border-[#2A2A2A] bg-[#1A1A1A] flex items-center justify-between px-4 shrink-0 z-30">
        <div className="flex items-center gap-3">
          <div className="w-6 h-6 bg-blue-600 rounded flex items-center justify-center font-bold text-xs text-white shadow-lg shadow-blue-500/20">
            <Code size={14} />
          </div>
          <span className="text-xs font-semibold tracking-tight text-[#A0A0A0]">
            PyIDE Lite <span className="text-[#666] ml-1 font-normal">v1.2.0</span>
          </span>
        </div>
        
        <div className="flex items-center gap-4">
          <div className="flex bg-[#2A2A2A] rounded px-2 py-0.5 gap-2 items-center">
             <div className={cn("w-1.5 h-1.5 rounded-full", isReady ? "bg-green-500 shadow-[0_0_4px_rgba(34,197,94,0.5)]" : "bg-zinc-600 animate-pulse")}></div>
             <span className="text-[10px] text-[#A0A0A0] font-mono leading-none">{isReady ? 'Python 3.12 Ready' : 'Initializing...'}</span>
          </div>
          
          <div className="flex gap-2">
            {activeFile && (
              <button 
                onClick={() => handleAiAction('explain', activeFile.content)}
                className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 rounded text-[10px] uppercase tracking-wider font-bold text-blue-400 border border-blue-500/20 flex items-center gap-1.5 transition-all active:scale-95"
              >
                <Sparkles size={10} /> Explain
              </button>
            )}
            {activeTab === 'ide' && activeFile?.type === 'python' && (
              <button 
                onClick={handleRunIDE}
                disabled={isExecuting}
                className="px-3 py-1 bg-blue-600 hover:bg-blue-500 disabled:bg-[#333] rounded text-[10px] uppercase tracking-wider font-bold text-white transition-all active:scale-95 flex items-center gap-1.5"
              >
                {isExecuting ? <Loader2 className="animate-spin" size={10} /> : <Play size={10} fill="currentColor" />}
                Run Script
              </button>
            )}
            {missingPackage && (
              <button 
                onClick={handleInstallMissing}
                disabled={isInstalling}
                className="px-3 py-1 bg-amber-600 hover:bg-amber-500 disabled:bg-[#333] rounded text-[10px] uppercase tracking-wider font-bold text-white transition-all active:scale-95 flex items-center gap-1.5 animate-bounce shadow-lg shadow-amber-500/20"
              >
                {isInstalling ? <Loader2 className="animate-spin" size={10} /> : <PackageIcon size={10} />}
                Install {missingPackage.pkg}
              </button>
            )}
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Main Nav (Left strip) */}
        <nav className={cn(
          "border-r border-[#2A2A2A] bg-[#141414] flex flex-col items-center py-4 gap-2 shrink-0 shadow-2xl z-40 transition-all duration-300",
          viewMode === 'desktop' ? "w-48 px-3 items-start" : "w-12 px-0 items-center"
        )}>
          {viewMode === 'desktop' && (
            <div className="px-3 mb-4 text-[10px] font-bold text-[#444] uppercase tracking-widest w-full border-b border-[#2A2A2A] pb-2">
              Navigation
            </div>
          )}
          
          <NavButton active={activeTab === 'files'} onClick={() => setActiveTab('files')} icon={<FilesIcon size={16} />} label="Files" expanded={viewMode === 'desktop'} />
          <NavButton active={activeTab === 'ide'} onClick={() => setActiveTab('ide')} icon={<Code size={16} />} label="IDE" expanded={viewMode === 'desktop'} />
          <NavButton active={activeTab === 'notebook'} onClick={() => setActiveTab('notebook')} icon={<BookOpen size={16} />} label="Notebook" expanded={viewMode === 'desktop'} />
          <NavButton active={activeTab === 'git'} onClick={() => setActiveTab('git')} icon={<Github size={16} />} label="Git" expanded={viewMode === 'desktop'} />
          <NavButton active={activeTab === 'packages'} onClick={() => setActiveTab('packages')} icon={<PackageIcon size={16} />} label="Packages" expanded={viewMode === 'desktop'} />
          <NavButton active={activeTab === 'ai'} onClick={() => setActiveTab('ai')} icon={<Sparkles size={16} />} label="Assistant" expanded={viewMode === 'desktop'} />
          
          <div className="mt-auto w-full">
            <NavButton active={false} onClick={() => {}} icon={<Settings size={16} />} label="Settings" expanded={viewMode === 'desktop'} />
          </div>
        </nav>

        {/* File Explorer Sidebar */}
        <AnimatePresence mode="wait">
          {(activeTab === 'files' || activeTab === 'ide') && (
            <motion.div
              initial={{ width: 0, opacity: 0 }}
              animate={{ width: 220, opacity: 1 }}
              exit={{ width: 0, opacity: 0 }}
              className="h-full overflow-hidden border-r border-[#2A2A2A]"
            >
              <FileSystem 
                nodes={nodes}
                activeFileId={activeFileId}
                onSelect={(id) => {
                  setActiveFileId(id);
                  setActiveTab('ide');
                }}
                onCreate={createNode}
                onDelete={deleteNode}
                onMove={moveNode}
              />
            </motion.div>
          )}
        </AnimatePresence>

        {/* Workspace */}
        <main className="flex-1 flex flex-col min-w-0 bg-[#0D0D0D]">
          {/* Tab Bar */}
          <div className="h-8 bg-[#1A1A1A] border-b border-[#2A2A2A] flex shrink-0">
            {activeFile && (
              <div className="px-4 flex items-center bg-[#0D0D0D] border-r border-[#2A2A2A] text-[11px] font-mono text-blue-400 gap-2">
                 {activeFile.name} <span className="text-[#444] hover:text-[#888] cursor-pointer">×</span>
              </div>
            )}
            <div className="px-4 flex items-center hover:bg-[#252525] border-r border-[#2A2A2A] text-[11px] font-mono text-[#666] cursor-pointer italic" onClick={() => setActiveTab('notebook')}>
               Notebook
            </div>
            <div className="px-4 flex items-center hover:bg-[#252525] border-r border-[#2A2A2A] text-[11px] font-mono text-[#666] cursor-pointer" onClick={() => setActiveTab('packages')}>
               Packages
            </div>
            <div className="px-4 flex items-center hover:bg-[#252525] border-r border-[#2A2A2A] text-[11px] font-mono text-[#666] cursor-pointer" onClick={() => setActiveTab('git')}>
               Git
            </div>
             <div className="px-4 flex items-center hover:bg-[#252525] border-r border-[#2A2A2A] text-[11px] font-mono text-[#666] cursor-pointer" onClick={() => setActiveTab('ai')}>
               Assistant
            </div>
          </div>

          <div className="flex-1 flex flex-col relative overflow-hidden">
            {activeTab === 'ide' && activeFile ? (
              <div className="flex-1 flex flex-col overflow-hidden">
                <CodeEditor 
                  code={activeFile.content} 
                  onChange={(content) => updateFile(activeFile.id, content)} 
                  language={activeFile.type} 
                />
                
                {/* Compact Console */}
                {activeFile.type === 'python' && (
                  <div className="h-40 border-t border-[#2A2A2A] bg-[#0A0A0A] flex flex-col shrink-0">
                    <div className="h-6 bg-[#1A1A1A] px-3 flex items-center justify-between border-b border-[#2A2A2A]">
                      <span className="text-[10px] font-bold text-[#555] uppercase tracking-widest flex items-center gap-2">
                        <Terminal size={10} /> Output Console
                      </span>
                      <span className="text-[9px] text-[#444] font-mono">{new Date().toLocaleTimeString('en-GB')}</span>
                    </div>
                    <div className="flex-1 overflow-auto p-3 font-mono text-[11px] text-[#E0E0E0] whitespace-pre-wrap selection:bg-white/10">
                      {lastOutput ? (
                        <div className={cn(lastOutput.startsWith('Error') ? "text-red-400" : "text-[#A0A0A0]")}>
                          {lastOutput.split('\n').map((line, i) => (
                            <div key={i} className="mb-0.5">
                              <span className="text-[#444] mr-2 opacity-50">&gt;</span>{line}
                            </div>
                          ))}
                        </div>
                      ) : (
                        <div className="text-[#333] italic">Runtime ready. Awaiting instruction...</div>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ) : activeTab === 'notebook' ? (
              <div className="flex-1 overflow-hidden flex flex-col">
                 <Notebook 
                  cells={notebookCells}
                  onUpdateCell={(id, code) => setNotebookCells(prev => prev.map(c => c.id === id ? { ...c, code } : c))}
                  onRunCell={handleRunCell}
                  onAddCell={addNotebookCell}
                  onRemoveCell={(id) => setNotebookCells(prev => prev.filter(c => c.id !== id))}
                  onInspectVariables={getVariables}
                />
              </div>
            ) : activeTab === 'packages' ? (
              <PackageManager />
            ) : activeTab === 'git' ? (
              <GitManager />
            ) : activeTab === 'ai' ? (
              <AIAssistant />
            ) : (
              <div className="flex-1 flex flex-col items-center justify-center text-[#333] space-y-4">
                <FilesIcon size={48} className="opacity-10" />
                <p className="text-sm">Select a file from the explorer to begin development</p>
              </div>
            )}
          </div>
        </main>
      </div>

      {/* Footer */}
      <footer className="h-6 border-t border-[#2A2A2A] bg-[#1A1A1A] flex items-center justify-between px-3 shrink-0 text-[10px] text-[#555]">
        <div className="flex gap-4 items-center">
          <span className="text-blue-500 font-medium">Main branch</span>
          <span className="opacity-50">Line 1, Col 1</span>
          <span>Spaces: 4</span>
          <span>UTF-8</span>
          <div className="h-3 w-px bg-[#2A2A2A]"></div>
          <span className="text-green-600 font-semibold uppercase tracking-tighter">● Online</span>
        </div>
        <div className="flex gap-4 items-center">
          <div 
            onClick={() => setViewMode(viewMode === 'desktop' ? 'mobile' : 'desktop')}
            className="flex items-center gap-2 bg-[#2A2A2A] rounded px-2 py-0.5 border border-blue-500/20 hover:border-blue-500/50 cursor-pointer transition-all active:scale-95"
          >
            <span className={cn("w-1.5 h-1.5 rounded-full", viewMode === 'desktop' ? "bg-blue-500 shadow-[0_0_4px_rgba(59,130,246,0.5)]" : "bg-zinc-600")}></span>
            <span className="text-[9px] uppercase font-bold tracking-widest text-[#888]">{viewMode} Mode</span>
          </div>
          <span className="hover:text-[#AAA] cursor-pointer transition-colors flex items-center gap-1">
             <Shield size={10} /> Security Checks Passed
          </span>
          <span className="hover:text-[#AAA] cursor-pointer transition-colors">Feedback</span>
        </div>
      </footer>
    </div>
  );
}

function NavButton({ active, onClick, icon, label, expanded }: { active: boolean, onClick: () => void, icon: React.ReactNode, label: string, expanded?: boolean }) {
  return (
    <button 
      onClick={onClick}
      className={cn(
        "group relative flex items-center rounded transition-all duration-200",
        expanded ? "w-full px-3 py-2 gap-3 mb-1" : "w-10 h-10 justify-center",
        active ? "bg-blue-600/10 text-blue-400" : "text-[#555] hover:text-[#A0A0A0] hover:bg-white/5"
      )}
    >
      <div className={cn("shrink-0", active ? "text-blue-500" : "")}>{icon}</div>
      
      {expanded && (
        <span className="text-[11px] font-bold uppercase tracking-widest whitespace-nowrap overflow-hidden text-ellipsis">
          {label}
        </span>
      )}

      {/* Tooltip (only when not expanded) */}
      {!expanded && (
        <div className="absolute left-14 px-2 py-1 bg-[#1A1A1A] border border-[#2A2A2A] text-[10px] text-white rounded opacity-0 group-hover:opacity-100 pointer-events-none transition-opacity whitespace-nowrap z-50 shadow-xl">
          {label}
        </div>
      )}

      {active && (
        <motion.div 
          layoutId="active-indicator"
          className={cn(
            "absolute bg-blue-500 rounded-r shadow-[0_0_8px_rgba(59,130,246,0.5)]",
            expanded ? "-left-3 w-1 h-3/5" : "-left-3 w-1 h-5"
          )}
        />
      )}
    </button>
  );
}
