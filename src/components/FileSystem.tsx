import React, { useState } from 'react';
import { 
  Plus, 
  Trash2, 
  Folder, 
  ChevronRight,
  ChevronDown,
  Edit2,
  Github,
  MoreVertical,
  FolderPlus,
  FileCode
} from 'lucide-react';
import { cn } from '../lib/utils';
import { FileItem, FileSystemNode, FileType } from '../types';

interface FileSystemProps {
  nodes: FileSystemNode[];
  activeFileId: string | null;
  onSelect: (id: string) => void;
  onCreate: (name: string, kind: 'file' | 'folder', type: FileType | undefined, parentId: string | null) => void;
  onDelete: (id: string) => void;
  onMove: (id: string, newParentId: string | null) => void;
}

export function FileSystem({ nodes, activeFileId, onSelect, onCreate, onDelete, onMove }: FileSystemProps) {
  const [expandedFolders, setExpandedFolders] = useState<Set<string>>(new Set(['root']));
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null);
  const [dragOverFolderId, setDragOverFolderId] = useState<string | null>(null);

  const toggleFolder = (id: string) => {
    setExpandedFolders(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const handleCreate = (kind: 'file' | 'folder', parentId: string | null = null) => {
    const defaultName = kind === 'file' ? 'script.py' : 'new_folder';
    const name = window.prompt(`Enter ${kind} name:`, defaultName);
    if (name) {
      const ext = name.split('.').pop()?.toLowerCase();
      const type: FileType | undefined = kind === 'file' ? (ext === 'py' ? 'python' : ext === 'md' ? 'markdown' : 'text') : undefined;
      onCreate(name, kind, type, parentId);
    }
  };

  const handleDragStart = (e: React.DragEvent, id: string) => {
    setDraggedNodeId(id);
    e.dataTransfer.setData('nodeId', id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragOver = (e: React.DragEvent, targetId: string | null) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (targetId !== dragOverFolderId) {
      setDragOverFolderId(targetId);
    }
  };

  const handleDrop = (e: React.DragEvent, targetId: string | null) => {
    e.preventDefault();
    setDragOverFolderId(null);
    const nodeId = e.dataTransfer.getData('nodeId');
    if (nodeId && nodeId !== targetId) {
      onMove(nodeId, targetId);
    }
    setDraggedNodeId(null);
  };

  const renderNode = (node: FileSystemNode, depth: number = 0) => {
    const isExpanded = expandedFolders.has(node.id);
    const children = nodes.filter(n => n.parentId === node.id);
    const isDragOver = dragOverFolderId === node.id;

    if (node.kind === 'folder') {
      return (
        <div key={node.id} className="space-y-0.5" onDragOver={(e) => handleDragOver(e, node.id)} onDrop={(e) => handleDrop(e, node.id)}>
          <div 
            draggable
            onDragStart={(e) => handleDragStart(e, node.id)}
            className={cn(
              "flex items-center gap-1.5 px-3 py-1 cursor-pointer transition-colors hover:bg-white/5 group relative",
              draggedNodeId === node.id && "opacity-40",
              isDragOver && "bg-blue-500/10"
            )}
            style={{ paddingLeft: `${depth * 12 + 12}px` }}
            onClick={() => toggleFolder(node.id)}
          >
            {isDragOver && <div className="absolute inset-0 border-2 border-blue-500/30 rounded pointer-events-none" />}
            <div className="text-[#444] group-hover:text-[#888]">
              {isExpanded ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
            </div>
            <Folder size={14} className={cn("text-blue-500/40 group-hover:text-blue-500/60", isExpanded && "text-blue-500/60")} />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#666] group-hover:text-[#A0A0A0] truncate">
              {node.name}
            </span>
            <div className="ml-auto flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
               <button onClick={(e) => { e.stopPropagation(); handleCreate('file', node.id); }} className="p-0.5 hover:text-white" title="New File"><Plus size={10} /></button>
               <button onClick={(e) => { e.stopPropagation(); onDelete(node.id); }} className="p-0.5 hover:text-red-500" title="Delete"><Trash2 size={10} /></button>
            </div>
          </div>
          {isExpanded && (
            <div className="border-l border-white/5 ml-[22px]">
              {children.map(child => renderNode(child, depth + 1))}
              {children.length === 0 && (
                <div className="px-6 py-1 text-[9px] text-[#333] font-bold uppercase italic tracking-widest">Empty Directory</div>
              )}
            </div>
          )}
        </div>
      );
    }

    return (
      <div 
        key={node.id}
        draggable
        onDragStart={(e) => handleDragStart(e, node.id)}
        className={cn(
          "group flex items-center gap-2 px-3 py-1 cursor-pointer transition-all text-[11px] font-mono border-l-2 relative",
          activeFileId === node.id ? "bg-blue-500/5 text-blue-400 border-blue-500" : "text-[#888] hover:bg-white/5 hover:text-[#E0E0E0] border-transparent",
          draggedNodeId === node.id && "opacity-40"
        )}
        style={{ paddingLeft: `${depth * 12 + 12}px` }}
        onClick={() => onSelect(node.id)}
      >
        {node.type === 'python' ? <span className="text-[10px] grayscale group-hover:grayscale-0 transition-opacity">🐍</span> : 
         node.type === 'markdown' ? <span className="text-[10px] opacity-60">📝</span> : 
         <span className="text-[10px] opacity-40">📄</span>}
        <span className="truncate flex-1 tracking-tight">{node.name}</span>
        <button 
          onClick={(e) => { e.stopPropagation(); onDelete(node.id); }}
          className="p-0.5 opacity-0 group-hover:opacity-100 hover:text-red-500 transition-all"
        >
          <Trash2 size={10} />
        </button>
      </div>
    );
  };

  const rootNodes = nodes.filter(n => n.parentId === null);

  return (
    <div className="w-full bg-[#0A0A0A] flex flex-col h-full shrink-0 select-none pb-2 border-r border-[#1A1A1A]">
      <div className="p-3 flex items-center justify-between border-b border-[#1A1A1A] bg-[#0E0E0E]">
        <h3 className="text-[9px] font-black uppercase tracking-[0.2em] text-[#444] flex items-center gap-2">
          Project Files
        </h3>
        <div className="flex items-center gap-1.5">
          <button 
            onClick={() => handleCreate('file', null)}
            className="p-1 hover:bg-[#1A1A1A] rounded text-[#444] hover:text-blue-500 transition-colors"
            title="New File"
          >
            <FileCode size={14} />
          </button>
          <button 
            onClick={() => handleCreate('folder', null)}
            className="p-1 hover:bg-[#1A1A1A] rounded text-[#444] hover:text-amber-500 transition-colors"
            title="New Folder"
          >
            <FolderPlus size={14} />
          </button>
        </div>
      </div>

      <div 
        className="flex-1 overflow-auto py-2 space-y-0.5 custom-scrollbar"
        onDragOver={(e) => handleDragOver(e, null)}
        onDrop={(e) => handleDrop(e, null)}
      >
        {rootNodes.map(node => renderNode(node))}
      </div>
      
      <div className="px-4 py-2 bg-[#0E0E0E] border-t border-[#1A1A1A] flex items-center justify-between opacity-50">
          <div className="text-[9px] font-bold text-[#444] uppercase tracking-widest">Local Workspace</div>
          <div className="text-[8px] font-mono text-[#222] uppercase tracking-[0.3em]">Persistent</div>
      </div>
    </div>
  );
}

function ContextMenuItem({ icon, label, onClick, destructive }: { icon: React.ReactNode, label: string, onClick: () => void, destructive?: boolean }) {
  return (
    <button 
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      className={cn(
        "w-full flex items-center gap-2 px-3 py-1.5 text-[10px] uppercase font-bold tracking-widest transition-colors text-left",
        destructive ? "text-red-500 hover:bg-red-500/10" : "text-[#888] hover:bg-blue-600/10 hover:text-white"
      )}
    >
      <span className="opacity-70">{icon}</span>
      {label}
    </button>
  );
}
