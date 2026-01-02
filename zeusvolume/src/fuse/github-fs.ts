let fuseBindings: any;

try {
  fuseBindings = require('fuse-bindings');
} catch (e) {
  fuseBindings = null;
}

import * as path from 'path';
import { GitHubAPI } from '../github/api';

export interface GitHubFSOptions {
  github: GitHubAPI;
  mountPath: string;
  commitMessage?: string;
  branch?: string;
}

interface FileCache {
  content: string;
  sha: string;
  mtime: Date;
}

interface DirectoryCache {
  entries: DirEnt[];
  mtime: Date;
}

interface DirEnt {
  ino: number;
  name: string;
  type: number;
  size: number;
  mode: number;
  nlink: number;
  uid: number;
  gid: number;
  atime: Date;
  mtime: Date;
  ctime: Date;
}

const S_IFDIR = 0o40000;
const S_IFREG = 0o100000;
const S_IFLNK = 0o120000;

export class GitHubFS {
  private github: GitHubAPI;
  private mountPath: string;
  private commitMessage: string;
  private branch: string;
  private mounted: boolean = false;
  private fuse: any;
  
  private fileCache: Map<string, FileCache> = new Map();
  private dirCache: Map<string, DirectoryCache> = new Map();
  
  constructor(options: GitHubFSOptions) {
    this.github = options.github;
    this.mountPath = options.mountPath;
    this.commitMessage = options.commitMessage || 'Update via ZeusVolume';
    this.branch = options.branch || 'main';
    this.fuse = null;
  }
  
  isAvailable(): boolean {
    return fuseBindings !== null;
  }
  
  async mount(): Promise<void> {
    if (!fuseBindings) {
      throw new Error('FUSE bindings not available. Please install libfuse-dev and rebuild.');
    }
    
    return new Promise((resolve, reject) => {
      this.fuse = fuseBindings(this.mountPath, {
        force: true,
        nonempty: true,
        allowOther: true
      });
      
      this.fuse.readdir = this.readdir.bind(this);
      this.fuse.statfs = this.statfs.bind(this);
      this.fuse.access = this.access.bind(this);
      this.fuse.readlink = this.readlink.bind(this);
      this.fuse.mknod = this.mknod.bind(this);
      this.fuse.mkdir = this.mkdir.bind(this);
      this.fuse.unlink = this.unlink.bind(this);
      this.fuse.rmdir = this.rmdir.bind(this);
      this.fuse.symlink = this.symlink.bind(this);
      this.fuse.rename = this.rename.bind(this);
      this.fuse.link = this.link.bind(this);
      this.fuse.chmod = this.chmod.bind(this);
      this.fuse.chown = this.chown.bind(this);
      this.fuse.truncate = this.truncate.bind(this);
      this.fuse.open = this.open.bind(this);
      this.fuse.read = this.read.bind(this);
      this.fuse.write = this.write.bind(this);
      this.fuse.release = this.release.bind(this);
      this.fuse.fsync = this.fsync.bind(this);
      this.fuse.flush = this.flush.bind(this);
      this.fuse.getxattr = this.getxattr.bind(this);
      this.fuse.setxattr = this.setxattr.bind(this);
      this.fuse.listxattr = this.listxattr.bind(this);
      this.fuse.removexattr = this.removexattr.bind(this);
      
      this.fuse.options = {
        ro: false,
        rofs: false,
        force: true,
        max_read: 131072
      };
      
      this.fuse.mount((err: Error | null) => {
        if (err) {
          this.mounted = false;
          reject(err);
        } else {
          this.mounted = true;
          resolve();
        }
      });
    });
  }
  
  async unmount(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.fuse || !this.mounted) {
        resolve();
        return;
      }
      
      this.fuse.unmount((err: Error | null) => {
        if (err) {
          console.error('FUSE unmount error:', err);
        }
        this.mounted = false;
        this.fuse = null;
        resolve();
      });
    });
  }
  
  isMounted(): boolean {
    return this.mounted;
  }
  
  private async readdir(req: any, path: string, cb: (err: number | null, entries?: DirEnt[]) => void): Promise<void> {
    try {
      const cached = this.dirCache.get(path);
      if (cached && Date.now() - cached.mtime.getTime() < 5000) {
        cb(0, cached.entries);
        return;
      }
      
      const contents = await this.github.getContents(path === '/' ? '' : path, this.branch);
      
      const entries: DirEnt[] = [];
      
      for (const item of contents) {
        const mode = item.type === 'dir' ? 
          S_IFDIR | 0o755 : 
          S_IFREG | 0o644;
        
        entries.push({
          ino: this.hashPath(item.path),
          name: item.name,
          type: item.type === 'dir' ? 2 : 1,
          size: item.type === 'file' ? item.size : 4096,
          mode,
          nlink: item.type === 'dir' ? 2 : 1,
          uid: process.getuid?.() || 0,
          gid: process.getgid?.() || 0,
          atime: new Date(),
          mtime: new Date(),
          ctime: new Date()
        });
      }
      
      this.dirCache.set(path, {
        entries,
        mtime: new Date()
      });
      
      const parentPath = path === '/' ? '' : path.split('/').slice(0, -1).join('/');
      if (this.dirCache.has(parentPath)) {
        this.dirCache.delete(parentPath);
      }
      
      cb(0, entries);
    } catch (error: any) {
      console.error('readdir error:', error);
      cb(-2);
    }
  }
  
  private statfs(req: any, cb: (err: number | null, stats?: any) => void): void {
    cb(0, {
      bsize: 4096,
      frsize: 4096,
      blocks: 1000000,
      bfree: 500000,
      bavail: 500000,
      files: 100000,
      ffree: 50000,
      favail: 50000,
      fsid: 0,
      flag: 0,
      namax: 255
    });
  }
  
  private access(req: any, path: string, mode: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private readlink(req: any, path: string, cb: (err: number | null, target?: string) => void): void {
    cb(-5);
  }
  
  private mknod(req: any, path: string, mode: number, dev: number, cb: (err: number | null, node?: { ino: number }) => void): void {
    if ((mode & 0o170000) === S_IFREG) {
      this.createOrUpdateFile(path, '', cb);
    } else {
      cb(-5);
    }
  }
  
  private async mkdir(req: any, path: string, mode: number, cb: (err: number | null, node?: { ino: number }) => void): Promise<void> {
    try {
      const message = `${this.commitMessage}: Create directory ${path}`;
      await this.github.createDirectory(path, message, this.branch);
      
      this.dirCache.delete(path);
      
      cb(0, { ino: this.hashPath(path) });
    } catch (error: any) {
      console.error('mkdir error:', error);
      cb(-5);
    }
  }
  
  private async unlink(req: any, path: string, cb: (err: number) => void): Promise<void> {
    try {
      const sha = await this.github.getFileSha(path, this.branch);
      if (!sha) {
        cb(-2);
        return;
      }
      
      const message = `${this.commitMessage}: Delete ${path}`;
      await this.github.deleteFile(path, message, sha, this.branch);
      
      this.fileCache.delete(path);
      const parentPath = path.split('/').slice(0, -1).join('/') || '/';
      this.dirCache.delete(parentPath);
      
      cb(0);
    } catch (error: any) {
      console.error('unlink error:', error);
      cb(-5);
    }
  }
  
  private async rmdir(req: any, path: string, cb: (err: number) => void): Promise<void> {
    try {
      const sha = await this.github.getFileSha(`${path}/.gitkeep`, this.branch);
      if (sha) {
        const message = `${this.commitMessage}: Delete directory ${path}`;
        await this.github.deleteFile(`${path}/.gitkeep`, message, sha, this.branch);
      }
      
      this.dirCache.delete(path);
      const parentPath = path.split('/').slice(0, -1).join('/') || '/';
      this.dirCache.delete(parentPath);
      
      cb(0);
    } catch (error: any) {
      console.error('rmdir error:', error);
      cb(-5);
    }
  }
  
  private symlink(req: any, target: string, path: string, cb: (err: number | null, node?: { ino: number }) => void): void {
    cb(-5);
  }
  
  private rename(req: any, src: string, dest: string, cb: (err: number) => void): void {
    console.log('rename not fully implemented:', src, '->', dest);
    cb(-5);
  }
  
  private link(req: any, src: string, dest: string, cb: (err: number | null, node?: { ino: number }) => void): void {
    cb(-5);
  }
  
  private chmod(req: any, path: string, mode: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private chown(req: any, path: string, uid: number, gid: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private async truncate(req: any, path: string, size: number, cb: (err: number | null, node?: { ino: number; size: number; mtime: Date }) => void): Promise<void> {
    try {
      const content = await this.github.getFileContent(path, this.branch);
      const truncated = content.substring(0, size);
      
      await this.createOrUpdateFile(path, truncated, (err, node) => {
        if (err) {
          cb(err);
        } else {
          cb(0, { ino: node?.ino || this.hashPath(path), size: truncated.length, mtime: new Date() });
        }
      });
    } catch (error: any) {
      console.error('truncate error:', error);
      cb(-2);
    }
  }
  
  private async open(req: any, path: string, flags: number, cb: (err: number | null, fd?: number) => void): Promise<void> {
    try {
      const sha = await this.github.getFileSha(path, this.branch);
      
      if (!sha && (flags & 0o100)) {
        await this.createOrUpdateFile(path, '', () => {});
      }
      
      const fd = this.hashPath(path);
      cb(0, fd);
    } catch (error: any) {
      console.error('open error:', error);
      cb(-2);
    }
  }
  
  private async read(req: any, path: string, fd: number, buf: Buffer, len: number, offset: number, cb: (err: number | null, bytesRead?: number) => void): Promise<void> {
    try {
      let cached = this.fileCache.get(path);
      
      if (!cached || Date.now() - cached.mtime.getTime() > 5000) {
        const content = await this.github.getFileContent(path, this.branch);
        const sha = await this.github.getFileSha(path, this.branch) || '';
        
        cached = {
          content,
          sha,
          mtime: new Date()
        };
        
        this.fileCache.set(path, cached);
      }
      
      const content = cached.content;
      const remaining = Math.max(0, content.length - offset);
      const toRead = Math.min(len, remaining);
      
      if (toRead <= 0) {
        cb(0, 0);
        return;
      }
      
      const slice = content.substring(offset, offset + toRead);
      buf.write(slice, 0, toRead);
      
      cb(0, toRead);
    } catch (error: any) {
      console.error('read error:', error);
      cb(-5);
    }
  }
  
  private async write(req: any, path: string, fd: number, buf: Buffer, len: number, offset: number, cb: (err: number | null, bytesWritten?: number) => void): Promise<void> {
    try {
      let content = '';
      const cached = this.fileCache.get(path);
      
      if (cached) {
        content = cached.content;
      } else {
        try {
          content = await this.github.getFileContent(path, this.branch);
        } catch {
          content = '';
        }
      }
      
      const writtenContent = buf.toString('utf-8', 0, len);
      const newContent = content.substring(0, offset) + writtenContent + content.substring(offset + len);
      
      await this.createOrUpdateFile(path, newContent, (err, node) => {
        if (err) {
          cb(err);
        } else {
          cb(0, len);
        }
      });
    } catch (error: any) {
      console.error('write error:', error);
      cb(-5);
    }
  }
  
  private release(req: any, path: string, fd: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private async fsync(req: any, path: string, fd: number, datasync: boolean, cb: (err: number) => void): Promise<void> {
    cb(0);
  }
  
  private flush(req: any, path: string, fd: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private getxattr(req: any, path: string, name: string, size: number, cb: (err: number | null, buf?: Buffer) => void): void {
    cb(-61);
  }
  
  private setxattr(req: any, path: string, name: string, value: Buffer, size: number, flags: number, cb: (err: number) => void): void {
    cb(0);
  }
  
  private listxattr(req: any, path: string, size: number, cb: (err: number | null, buf?: Buffer) => void): void {
    cb(0);
  }
  
  private removexattr(req: any, path: string, name: string, cb: (err: number) => void): void {
    cb(0);
  }
  
  private async createOrUpdateFile(
    path: string, 
    content: string, 
    cb: (err: number | null, node?: { ino: number }) => void
  ): Promise<void> {
    try {
      const sha = await this.github.getFileSha(path, this.branch);
      const message = `${this.commitMessage}: ${sha ? 'Update' : 'Create'} ${path}`;
      
      if (sha) {
        await this.github.updateFile(path, content, message, sha, this.branch);
      } else {
        await this.github.createFile(path, content, message, this.branch);
      }
      
      this.fileCache.delete(path);
      this.dirCache.delete(path);
      
      const parentPath = path.split('/').slice(0, -1).join('/') || '/';
      this.dirCache.delete(parentPath);
      
      cb(0, { ino: this.hashPath(path) });
    } catch (error: any) {
      console.error('createOrUpdateFile error:', error);
      cb(-5);
    }
  }
  
  private hashPath(p: string): number {
    const crypto = require('crypto');
    const hash = crypto.createHash('md5').update(p).digest();
    return hash.readUInt32BE(0);
  }
}
