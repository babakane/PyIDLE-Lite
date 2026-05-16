import git from 'isomorphic-git';
import http from 'isomorphic-git/http/web';
import FS from '@isomorphic-git/lightning-fs';

const fs = new FS('pyide_git_fs');

export const gitService = {
  fs: fs.promises,
  dir: '/project',

  async init() {
    try {
      await this.fs.mkdir(this.dir);
    } catch (e) {}
  },

  async clone(url: string, token?: string) {
    await this.init();
    await git.clone({
      fs,
      http,
      dir: this.dir,
      url,
      singleBranch: true,
      depth: 1,
      onAuth: () => ({ username: token, password: '' }),
    });
  },

  async getStatus() {
    const filenames = await git.listFiles({ fs, dir: this.dir });
    const status = [];
    for (const filepath of filenames) {
      const s = await git.status({ fs, dir: this.dir, filepath });
      if (s !== 'unmodified') {
        status.push({ filepath, status: s });
      }
    }
    return status;
  },

  async add(filepath: string) {
    await git.add({ fs, dir: this.dir, filepath });
  },

  async commit(message: string, author: { name: string, email: string }) {
    return await git.commit({
      fs,
      dir: this.dir,
      message,
      author,
    });
  },

  async push(token: string) {
    return await git.push({
      fs,
      http,
      dir: this.dir,
      onAuth: () => ({ username: token, password: '' }),
    });
  },

  async currentBranch() {
    return await git.currentBranch({ fs, dir: this.dir });
  },

  async listBranches() {
    return await git.listBranches({ fs, dir: this.dir });
  },

  async listRemoteBranches() {
    return await git.listBranches({ fs, dir: this.dir, remote: 'origin' });
  },

  async checkout(ref: string) {
    await git.checkout({ fs, dir: this.dir, ref });
  },

  async createBranch(name: string) {
    await git.branch({ fs, dir: this.dir, ref: name });
  }
};
