import React, { useState, useEffect } from 'react';
import { Github, GitBranch, GitCommit, GitPullRequest, GitMerge, Download, Upload, Plus, Trash2, Loader2, LogOut, CheckCircle2, AlertCircle } from 'lucide-react';
import { gitService } from '../services/gitService';
import { cn } from '../lib/utils';

export function GitManager() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [repoUrl, setRepoUrl] = useState('');
  const [isCloning, setIsCloning] = useState(false);
  const [changes, setChanges] = useState<{ filepath: string, status: string }[]>([]);
  const [commitMessage, setCommitMessage] = useState('');
  const [isCommiting, setIsCommiting] = useState(false);
  const [isPushing, setIsPushing] = useState(false);
  const [logs, setLogs] = useState<{ msg: string, type: 'info' | 'error' | 'success' }[]>([]);
  const [currentBranch, setCurrentBranch] = useState<string | null>(null);
  const [branches, setBranches] = useState<string[]>([]);
  const [remoteBranches, setRemoteBranches] = useState<string[]>([]);
  const [newBranchName, setNewBranchName] = useState('');
  const [isCreatingBranch, setIsCreatingBranch] = useState(false);

  useEffect(() => {
    checkAuthStatus();
    refreshGitInfo();

    const handleOAuthSuccess = (event: MessageEvent) => {
      if (event.data?.type === 'OAUTH_AUTH_SUCCESS' && event.data?.provider === 'github') {
        checkAuthStatus();
      }
    };
    window.addEventListener('message', handleOAuthSuccess);
    return () => window.removeEventListener('message', handleOAuthSuccess);
  }, []);

  const refreshGitInfo = async () => {
    await refreshChanges();
    await refreshBranches();
  };

  const refreshBranches = async () => {
    try {
      const branch = await gitService.currentBranch();
      const allBranches = await gitService.listBranches();
      let remotes: string[] = [];
      try {
        remotes = await gitService.listRemoteBranches();
      } catch (e) {
        console.warn('Could not list remote branches:', e);
      }
      setCurrentBranch(branch || 'DETACHED');
      setBranches(allBranches);
      setRemoteBranches(remotes);
    } catch (e) {
      console.error('Git branch error:', e);
    }
  };

  const handleCheckout = async (branch: string) => {
    try {
      await gitService.checkout(branch);
      setLogs(prev => [...prev, { msg: `Switched to branch ${branch}`, type: 'info' }]);
      refreshGitInfo();
    } catch (err: any) {
      setLogs(prev => [...prev, { msg: `Checkout failed: ${err.message}`, type: 'error' }]);
    }
  };

  const handleCreateBranch = async () => {
    if (!newBranchName) return;
    setIsCreatingBranch(true);
    try {
      await gitService.createBranch(newBranchName);
      setLogs(prev => [...prev, { msg: `Created branch ${newBranchName}`, type: 'success' }]);
      setNewBranchName('');
      refreshGitInfo();
    } catch (err: any) {
      setLogs(prev => [...prev, { msg: `Create branch failed: ${err.message}`, type: 'error' }]);
    }
    setIsCreatingBranch(false);
  };

  const checkAuthStatus = async () => {
    const res = await fetch('/api/auth/github/status');
    const data = await res.json();
    setIsAuthenticated(data.authenticated);
    if (data.authenticated) {
      const tokenRes = await fetch('/api/github/token');
      const tokenData = await tokenRes.json();
      setToken(tokenData.token);
    } else {
      setToken(null);
    }
  };

  const handleLogin = async () => {
    const res = await fetch('/api/auth/github/url');
    const { url } = await res.json();
    window.open(url, 'github_oauth', 'width=600,height=700');
  };

  const handleLogout = async () => {
    await fetch('/api/auth/logout', { method: 'POST' });
    setIsAuthenticated(false);
    setToken(null);
  };

  const refreshChanges = async () => {
    try {
      const status = await gitService.getStatus();
      setChanges(status);
    } catch (e) {
      console.error('Git status error:', e);
    }
  };

  const handleClone = async () => {
    if (!repoUrl) return;
    setIsCloning(true);
    setLogs(prev => [...prev, { msg: `Cloning ${repoUrl}...`, type: 'info' }]);
    try {
      await gitService.clone(repoUrl, token || undefined);
      setLogs(prev => [...prev, { msg: 'Successfully cloned repository', type: 'success' }]);
      refreshChanges();
    } catch (err: any) {
      setLogs(prev => [...prev, { msg: `Clone failed: ${err.message}`, type: 'error' }]);
    }
    setIsCloning(false);
  };

  const handleStage = async (filepath: string) => {
    await gitService.add(filepath);
    refreshChanges();
  };

  const handleCommit = async () => {
    if (!commitMessage) return;
    setIsCommiting(true);
    try {
      await gitService.commit(commitMessage, { name: 'PyIDE User', email: 'user@pyide.lite' });
      setLogs(prev => [...prev, { msg: 'Committed changes', type: 'success' }]);
      setCommitMessage('');
      refreshChanges();
    } catch (err: any) {
      setLogs(prev => [...prev, { msg: `Commit failed: ${err.message}`, type: 'error' }]);
    }
    setIsCommiting(false);
  };

  const handlePush = async () => {
    if (!token) return;
    setIsPushing(true);
    setLogs(prev => [...prev, { msg: 'Pushing to remote...', type: 'info' }]);
    try {
      await gitService.push(token);
      setLogs(prev => [...prev, { msg: 'Successfully pushed to remote', type: 'success' }]);
      refreshChanges();
    } catch (err: any) {
      setLogs(prev => [...prev, { msg: `Push failed: ${err.message}`, type: 'error' }]);
    }
    setIsPushing(false);
  };

  return (
    <div className="flex-1 overflow-auto p-8 max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <div className="space-y-1">
          <h2 className="text-xl font-bold flex items-center gap-2 uppercase tracking-wide">
            <Github className="text-blue-500" size={20} /> GitHub Integration
          </h2>
          <p className="text-[#555] text-[10px] uppercase font-bold tracking-widest">
            Manage repositories, stage changes, and push code
          </p>
        </div>
        {!isAuthenticated ? (
          <button 
            onClick={handleLogin}
            className="flex items-center gap-2 px-4 py-2 bg-zinc-900 border border-[#2A2A2A] hover:border-blue-500/50 text-xs font-bold uppercase transition-all rounded"
          >
            <Github size={16} /> Link GitHub Account
          </button>
        ) : (
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-2 px-3 py-1 bg-blue-500/10 border border-blue-500/20 rounded text-[10px] font-bold text-blue-400 uppercase tracking-widest">
               <Github size={12} /> Connected
             </div>
             <button onClick={handleLogout} className="text-[#444] hover:text-red-500 transition-colors">
               <LogOut size={16} />
             </button>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="space-y-6">
          {/* Branch Section */}
          <section className="space-y-3 bg-[#111] p-4 rounded border border-[#2A2A2A] shadow-inner">
             <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-blue-500/70">Current Branch</h3>
                <div className="px-2 py-0.5 bg-blue-600/20 border border-blue-500/50 rounded text-[11px] font-mono text-blue-400 flex items-center gap-2">
                   <GitBranch size={12} /> {currentBranch || 'N/A'}
                </div>
             </div>
             
             <div className="space-y-4">
                <div className="space-y-2">
                   <div className="text-[9px] font-bold text-[#444] uppercase tracking-widest flex items-center gap-2">
                     <div className="w-1 h-1 bg-blue-500 rounded-full"></div> Local Branches
                   </div>
                   <div className="flex flex-wrap gap-2">
                      {branches.map(b => (
                        <button 
                          key={b}
                          onClick={() => handleCheckout(b)}
                          className={cn(
                            "px-2 py-1 text-[10px] font-mono rounded border transition-all flex items-center gap-1.5",
                            b === currentBranch ? "bg-blue-500 text-white border-blue-400" : "bg-[#1A1A1A] text-[#666] border-[#2A2A2A] hover:border-blue-500/30 hover:text-white"
                          )}
                        >
                          <GitBranch size={10} /> {b}
                        </button>
                      ))}
                   </div>
                </div>

                {remoteBranches.length > 0 && (
                  <div className="space-y-2">
                     <div className="text-[9px] font-bold text-[#444] uppercase tracking-widest flex items-center gap-2">
                       <div className="w-1 h-1 bg-amber-500 rounded-full"></div> Remote Branches (origin)
                     </div>
                     <div className="flex flex-wrap gap-2 text-zinc-500">
                        {remoteBranches.map(b => (
                          <div 
                            key={b}
                            className="px-2 py-1 text-[10px] font-mono rounded border border-[#1A1A1A] bg-[#0A0A0A] flex items-center gap-1.5 opacity-60"
                          >
                            <GitPullRequest size={10} /> {b}
                          </div>
                        ))}
                     </div>
                  </div>
                )}
             </div>

             <div className="pt-2 flex gap-2">
                <input 
                   type="text" 
                   value={newBranchName}
                   onChange={(e) => setNewBranchName(e.target.value)}
                   placeholder="New branch name..."
                   className="flex-1 bg-[#0A0A0A] border border-[#222] rounded px-3 py-1.5 text-xs text-[#A0A0A0] placeholder:text-[#333] focus:outline-none focus:border-blue-500/30 font-mono"
                />
                <button 
                  onClick={handleCreateBranch}
                  disabled={isCreatingBranch || !newBranchName}
                  className="px-4 py-1.5 bg-[#1A1A1A] border border-[#2A2A2A] hover:border-blue-500/50 text-[10px] font-bold uppercase transition-all rounded"
                >
                  Create
                </button>
             </div>
          </section>

          {/* Repository Section */}
          <section className="space-y-3">
             <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#555]">Clone Remote</h3>
             <div className="flex gap-2">
                <input 
                  type="text" 
                  value={repoUrl}
                  onChange={(e) => setRepoUrl(e.target.value)}
                  placeholder="https://github.com/user/repo.git"
                  className="flex-1 bg-[#0A0A0A] border border-[#222] rounded px-3 py-1.5 text-xs text-[#A0A0A0] placeholder:text-[#333] focus:outline-none focus:border-blue-500/30 font-mono"
                />
                <button 
                  onClick={handleClone}
                  disabled={isCloning || !repoUrl}
                  className="px-4 py-1.5 bg-[#1A1A1A] border border-[#2A2A2A] hover:border-blue-500/50 disabled:opacity-50 text-[10px] font-bold uppercase tracking-widest transition-all rounded flex items-center gap-2"
                >
                  {isCloning ? <Loader2 size={12} className="animate-spin" /> : <Download size={12} />}
                  Clone
                </button>
             </div>
          </section>

          {/* Staging & Changes Section */}
          <section className="space-y-3">
             <div className="flex items-center justify-between">
                <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#555]">Source Control</h3>
                <button onClick={refreshChanges} className="text-[9px] font-bold uppercase text-blue-500/70 hover:text-blue-500">Refresh</button>
             </div>
             <div className="bg-[#0A0A0A] border border-[#222] rounded min-h-[150px] overflow-hidden flex flex-col">
                {changes.length === 0 ? (
                  <div className="flex-1 flex items-center justify-center text-[#333] text-[10px] uppercase font-bold tracking-widest italic">
                    No Changes Detected
                  </div>
                ) : (
                  <div className="divide-y divide-[#222]">
                    {changes.map((change, i) => (
                      <div key={i} className="flex items-center justify-between p-2 hover:bg-[#111] transition-colors">
                        <div className="flex items-center gap-3 min-w-0">
                           <span className={cn(
                             "text-[9px] font-bold px-1 rounded-sm uppercase tracking-tighter shrink-0",
                             change.status === 'modified' ? "text-yellow-500 bg-yellow-500/10" : "text-green-500 bg-green-500/10"
                           )}>
                             {change.status}
                           </span>
                           <span className="text-[11px] font-mono text-[#A0A0A0] truncate">{change.filepath}</span>
                        </div>
                        <button 
                          onClick={() => handleStage(change.filepath)}
                          className="p-1 hover:bg-[#2A2A2A] rounded text-[#444] hover:text-blue-400 transition-colors"
                          title="Stage Change"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
             </div>
          </section>

          {/* Commit Section */}
          <section className="space-y-3">
             <textarea 
               value={commitMessage}
               onChange={(e) => setCommitMessage(e.target.value)}
               placeholder="Commit message..."
               className="w-full bg-[#0A0A0A] border border-[#222] rounded p-3 text-xs text-[#A0A0A0] placeholder:text-[#333] focus:outline-none focus:border-blue-500/30 font-mono h-20"
             />
             <div className="flex gap-2">
                <button 
                  onClick={handleCommit}
                  disabled={isCommiting || !commitMessage || changes.length === 0}
                  className="flex-1 px-4 py-2 bg-[#1A1A1A] border border-[#2A2A2A] hover:bg-blue-600/10 hover:border-blue-500/50 disabled:opacity-50 text-[10px] font-bold uppercase tracking-[0.2em] transition-all rounded flex items-center justify-center gap-2"
                >
                  {isCommiting ? <Loader2 size={12} className="animate-spin" /> : <GitCommit size={14} />}
                  Push Commit
                </button>
                <button 
                  onClick={handlePush}
                  disabled={isPushing || !isAuthenticated}
                  className="px-6 py-2 bg-blue-600 hover:bg-blue-500 disabled:bg-[#333] text-white text-[10px] font-bold uppercase tracking-[0.2em] transition-all rounded flex items-center justify-center gap-2 shadow-lg shadow-blue-500/20"
                >
                  {isPushing ? <Loader2 size={12} className="animate-spin" /> : <Upload size={14} />}
                  Push to Origin
                </button>
             </div>
          </section>
        </div>

        {/* Git Logs */}
        <div className="space-y-3">
           <h3 className="text-[10px] font-mono font-bold uppercase tracking-[0.2em] text-[#555]">Git Action Logs</h3>
           <div className="bg-black/50 border border-[#222] rounded p-4 min-h-[400px] h-full font-mono text-[11px] space-y-2 overflow-auto selection:bg-white/10">
              {logs.length === 0 && (
                <div className="text-[#222] italic">No actions performed...</div>
              )}
              {logs.map((log, i) => (
                <div key={i} className="flex items-start gap-2 leading-relaxed">
                   <span className="text-[#333] opacity-50 shrink-0">[{new Date().toLocaleTimeString('en-GB')}]</span>
                   <span className={cn(
                     "font-bold uppercase tracking-tighter shrink-0",
                     log.type === 'info' ? "text-blue-400" : log.type === 'success' ? "text-green-500" : "text-red-500"
                   )}>{log.type.substring(0, 3)}</span>
                   <span className={cn(
                     "break-words",
                     log.type === 'info' ? "text-[#888]" : log.type === 'success' ? "text-[#A0A0A0]" : "text-red-400"
                   )}>{log.msg}</span>
                </div>
              ))}
           </div>
        </div>
      </div>
    </div>
  );
}
