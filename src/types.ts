export type FileType = 'python' | 'markdown' | 'text';

export interface FileSystemNode {
  id: string;
  name: string;
  parentId: string | null;
  kind: 'file' | 'folder';
  content?: string;
  type?: FileType;
}

export interface FileItem extends FileSystemNode {
  kind: 'file';
  content: string;
  type: FileType;
}

export interface NotebookCell {
  id: string;
  code: string;
  output: string;
  status: 'idle' | 'running' | 'error' | 'success';
}

export type AppTab = 'ide' | 'notebook' | 'packages' | 'ai' | 'files' | 'git';
