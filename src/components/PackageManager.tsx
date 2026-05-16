import React, { useState } from 'react';
import { Package as PackageIcon, Search, Download, CheckCircle2, AlertCircle, Loader2, RefreshCw, FileText } from 'lucide-react';
import { usePython } from '../hooks/usePython';
import { useFiles } from '../hooks/useFiles';
import { cn } from '../lib/utils';

export function PackageManager() {
  const { installPackage, isReady } = usePython();
  const { files } = useFiles();
  const [query, setQuery] = useState('');
  const [isInstalling, setIsInstalling] = useState(false);
  const [logs, setLogs] = useState<{msg: string, type: 'info' | 'error' | 'success'}[]>([]);

  const handleInstall = async (e?: React.FormEvent, pkgName?: string) => {
    e?.preventDefault();
    const pkg = pkgName || query.trim();
    if (!pkg || !isReady) return;

    setIsInstalling(true);
    setLogs(prev => [...prev, { msg: `Installing ${pkg}...`, type: 'info' }]);
    
    const result = await installPackage(pkg);
    
    if (result?.success) {
      setLogs(prev => [...prev, { msg: `Successfully installed ${pkg}`, type: 'success' }]);
      if (!pkgName) setQuery('');
    } else {
      setLogs(prev => [...prev, { msg: `Failed to install ${pkg}: ${result?.error}`, type: 'error' }]);
    }
    setIsInstalling(false);
  };

  const handleSyncRequirements = async () => {
    const reqFile = files.find(f => f.name === 'requirements.txt');
    if (!reqFile) {
      setLogs(prev => [...prev, { msg: "requirements.txt not found in project explorer.", type: 'error' }]);
      return;
    }

    const packages = reqFile.content
      .split('\n')
      .map(line => line.trim())
      .filter(line => line && !line.startsWith('#'));

    if (packages.length === 0) {
      setLogs(prev => [...prev, { msg: "requirements.txt is empty.", type: 'info' }]);
      return;
    }

    setLogs(prev => [...prev, { msg: `Syncing ${packages.length} packages from requirements.txt...`, type: 'info' }]);
    
    for (const pkg of packages) {
      await handleInstall(undefined, pkg);
    }
    
    setLogs(prev => [...prev, { msg: "Sync operation completed.", type: 'success' }]);
  };

  return (
    <div className="flex-1 overflow-auto p-6 max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-sm font-bold flex items-center gap-2 uppercase tracking-wide">
            <PackageIcon className="text-blue-500" size={16} /> Package Manager
          </h2>
          <p className="text-[#555] text-[10px] uppercase font-bold tracking-widest">
            PyPI Infrastructure / .venv (Semi-Cloud Env)
          </p>
        </div>
        
        <button 
          onClick={handleSyncRequirements}
          disabled={!isReady || isInstalling}
          className="flex items-center gap-2 px-3 py-1.5 bg-[#1A1A1A] border border-[#2A2A2A] hover:border-blue-500/50 rounded text-[10px] font-bold uppercase tracking-widest text-[#888] hover:text-white transition-all disabled:opacity-50"
        >
          {isInstalling ? <Loader2 className="animate-spin" size={12} /> : <FileText size={12} />}
          Sync requirements.txt
        </button>
      </div>

      <form onSubmit={handleInstall} className="relative group">
        <div className="absolute inset-0 bg-blue-500/5 blur-xl group-focus-within:bg-blue-500/10 transition-colors pointer-events-none"></div>
        <input 
          type="text" 
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="SEARCH PIP..."
          className="relative w-full bg-[#111] border border-[#2A2A2A] rounded px-4 py-2 text-xs text-[#E0E0E0] placeholder:text-[#333] focus:outline-none focus:border-blue-500/50 transition-all font-mono uppercase tracking-widest"
          disabled={!isReady || isInstalling}
        />
        <button 
          type="submit"
          disabled={!isReady || isInstalling || !query}
          className="absolute right-1 top-1/2 -translate-y-1/2 p-1.5 bg-[#2A2A2A] hover:bg-blue-600 text-[#666] hover:text-white disabled:bg-transparent disabled:text-[#222] rounded transition-all"
        >
          {isInstalling ? <Loader2 className="animate-spin" size={14} /> : <Download size={14} />}
        </button>
      </form>

      <div className="space-y-3">
        <h3 className="text-[10px] font-mono uppercase tracking-widest text-[#555] font-bold">Execution Logs</h3>
        <div className="bg-[#0A0A0A] border border-[#222] rounded p-4 min-h-[250px] font-mono text-[11px] space-y-1.5 overflow-auto max-h-[400px] selection:bg-white/10">
          {logs.length === 0 && (
            <div className="text-[#222] flex items-center gap-2">
               <span className="animate-pulse opacity-50">_</span>
               Awaiting package request...
            </div>
          )}
          {logs.map((log, i) => (
            <div key={i} className="flex items-start gap-2 leading-relaxed">
              <span className="text-[#333] opacity-50 shrink-0">[{new Date().toLocaleTimeString('en-GB')}]</span>
              {log.type === 'info' && <span className="text-blue-400 shrink-0">INF</span>}
              {log.type === 'success' && <span className="text-green-500 shrink-0">OK</span>}
              {log.type === 'error' && <span className="text-red-500 shrink-0">ERR</span>}
              <span className={cn(
                "break-all",
                log.type === 'info' ? 'text-[#888]' : 
                log.type === 'success' ? 'text-[#A0A0A0]' : 'text-red-400'
              )}>
                {log.msg}
              </span>
            </div>
          ))}
        </div>
      </div>

      {!isReady && (
        <div className="p-3 bg-blue-500/5 border border-blue-500/10 rounded flex items-center gap-3 text-blue-400 text-[10px] uppercase font-bold tracking-widest">
          <Loader2 className="animate-spin text-blue-500" size={14} />
          Waking Python Engine...
        </div>
      )}
    </div>
  );
}
