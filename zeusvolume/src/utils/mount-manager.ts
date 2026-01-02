import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';
import { v4 as uuidv4 } from 'uuid';

export interface MountRecord {
  id: string;
  repo: string;
  mountPath: string;
  token?: string;
  branch: string;
  createdAt: Date;
  commitMessage: string;
}

export interface MountInstance {
  unmount: () => Promise<void>;
  isMounted: () => boolean;
  isAvailable?: () => boolean;
}

class MountManagerClass {
  private mountsDir: string;
  private mountsFile: string;
  private mounts: Map<string, MountRecord> = new Map();
  private instances: Map<string, MountInstance> = new Map();
  
  constructor() {
    this.mountsDir = path.join(os.homedir(), '.config', 'zeusvolume', 'mounts');
    this.mountsFile = path.join(this.mountsDir, 'mounts.json');
    this.ensureConfigDir();
    this.loadMounts();
  }
  
  private ensureConfigDir(): void {
    fs.ensureDirSync(this.mountsDir);
  }
  
  private loadMounts(): void {
    try {
      if (fs.existsSync(this.mountsFile)) {
        const data = fs.readFileSync(this.mountsFile, 'utf-8');
        const records: Record<string, MountRecord> = JSON.parse(data);
        
        for (const [id, record] of Object.entries(records)) {
          this.mounts.set(id, record);
        }
      }
    } catch (error) {
      console.error('Failed to load mounts:', error);
    }
  }
  
  private saveMounts(): void {
    try {
      const records: Record<string, MountRecord> = {};
      for (const [id, record] of this.mounts) {
        records[id] = record;
      }
      fs.writeFileSync(this.mountsFile, JSON.stringify(records, null, 2));
      fs.chmodSync(this.mountsFile, 0o600);
    } catch (error) {
      console.error('Failed to save mounts:', error);
    }
  }
  
  async saveMount(id: string, record: MountRecord): Promise<void> {
    this.mounts.set(id, record);
    this.saveMounts();
  }
  
  getMount(id: string): MountInstance | undefined {
    return this.instances.get(id);
  }
  
  getAllMounts(): Record<string, MountRecord> {
    const result: Record<string, MountRecord> = {};
    for (const [id, record] of this.mounts) {
      result[id] = record;
    }
    return result;
  }
  
  registerMount(id: string, instance: MountInstance): void {
    this.instances.set(id, instance);
  }
  
  removeMount(id: string): void {
    this.mounts.delete(id);
    this.instances.delete(id);
    this.saveMounts();
  }
  
  isMounted(id: string): boolean {
    const instance = this.instances.get(id);
    return instance?.isMounted() ?? false;
  }
  
  isPathMounted(mountPath: string): boolean {
    for (const [, record] of this.mounts) {
      if (record.mountPath === mountPath) {
        return true;
      }
    }
    return false;
  }
  
  getMountIdByPath(mountPath: string): string | null {
    for (const [id, record] of this.mounts) {
      if (record.mountPath === mountPath) {
        return id;
      }
    }
    return null;
  }
  
  async unmountAll(): Promise<void> {
    for (const [id, instance] of this.instances) {
      try {
        await instance.unmount();
      } catch (error) {
        console.error(`Failed to unmount ${id}:`, error);
      }
    }
    this.instances.clear();
    this.mounts.clear();
    this.saveMounts();
  }
  
  cleanupStaleMounts(): void {
    for (const [id, instance] of this.instances) {
      if (!instance.isMounted()) {
        this.mounts.delete(id);
        this.instances.delete(id);
      }
    }
    this.saveMounts();
  }
  
  generateMountId(): string {
    return uuidv4();
  }
}

export const MountManager = new MountManagerClass();
