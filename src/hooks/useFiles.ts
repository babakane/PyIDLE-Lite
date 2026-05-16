import { useState, useEffect } from 'react';
import { FileItem, FileSystemNode } from '../types';

const STORAGE_KEY = 'pyide_lite_files';

const DEFAULT_NODES: FileSystemNode[] = [
  {
    id: '1',
    name: 'hello.py',
    parentId: null,
    kind: 'file',
    content: 'print("Hello from PyIDE Lite!")\n\nimport math\nprint(f"PI is approximately {math.pi}")',
    type: 'python'
  },
  {
    id: '2',
    name: 'README.md',
    parentId: null,
    kind: 'file',
    content: '# Welcome to PyIDE Lite\n\nThis is a lightweight Python IDE and Notebook environment.\n\n### Features\n- **IDE**: Write and run scripts\n- **Notebook**: Interactive cell execution\n- **Packages**: Install from PyPI via micropip\n- **AI**: Gemini-powered assistance',
    type: 'markdown'
  },
  {
    id: '3',
    name: 'requirements.txt',
    parentId: null,
    kind: 'file',
    content: '# Add your packages here (one per line)\npyodide-http\n# openai\n# requests',
    type: 'markdown'
  }
];

export function useFiles() {
  const [nodes, setNodes] = useState<FileSystemNode[]>(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    return saved ? JSON.parse(saved) : DEFAULT_NODES;
  });

  const files = nodes.filter(n => n.kind === 'file') as FileItem[];
  
  const [activeFileId, setActiveFileId] = useState<string>(files[0]?.id || '');

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(nodes));
  }, [nodes]);

  const updateFile = (id: string, content: string) => {
    setNodes(prev => prev.map(n => n.id === id && n.kind === 'file' ? { ...n, content } : n));
  };

  const createNode = (name: string, kind: 'file' | 'folder', type?: FileItem['type'], parentId: string | null = null) => {
    const newNode: FileSystemNode = {
      id: Date.now().toString(),
      name,
      parentId,
      kind,
      ...(kind === 'file' ? { content: '', type: type || 'text' } : {})
    };
    setNodes(prev => [...prev, newNode]);
    if (kind === 'file') {
      setActiveFileId(newNode.id);
    }
    return newNode;
  };

  const moveNode = (id: string, newParentId: string | null) => {
    // Basic recursion check: can't move folder into itself
    if (id === newParentId) return;
    
    setNodes(prev => prev.map(n => n.id === id ? { ...n, parentId: newParentId } : n));
  };

  const deleteNode = (id: string) => {
    // Delete node and all its children recursively
    const nodesToDelete = new Set<string>([id]);
    const findChildren = (pid: string) => {
      nodes.forEach(n => {
        if (n.parentId === pid) {
          nodesToDelete.add(n.id);
          findChildren(n.id);
        }
      });
    };
    findChildren(id);

    setNodes(prev => prev.filter(n => !nodesToDelete.has(n.id)));
    if (nodesToDelete.has(activeFileId)) {
      const remainingFiles = nodes.filter(n => n.kind === 'file' && !nodesToDelete.has(n.id)) as FileItem[];
      setActiveFileId(remainingFiles[0]?.id || '');
    }
  };

  const activeFile = files.find(f => f.id === activeFileId);

  return { nodes, files, activeFileId, activeFile, setActiveFileId, updateFile, createNode, deleteNode, moveNode };
}
