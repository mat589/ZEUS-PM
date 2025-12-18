import { FileManager } from './file-manager';
import * as path from 'path';

export interface InstalledItem {
  name: string;
  version: string;
  fullName: string;
  installedPath: string;
  installationDate: string;
  type: 'package' | 'project';
}

export interface InstalledDatabase {
  packages: InstalledItem[];
  projects: InstalledItem[];
  lastUpdated: string;
}

export class MetadataTracker {
  private static readonly METADATA_FILE = path.join(process.cwd(), '.zeuspm', 'installed.json');

  static async trackInstallation(item: InstalledItem): Promise<void> {
    try {
      const db = await this.getDatabase();
      
      if (item.type === 'package') {
        // Remove existing package installation
        db.packages = db.packages.filter(p => p.name !== item.name || p.version !== item.version);
        db.packages.push(item);
      } else {
        // Remove existing project installation
        db.projects = db.projects.filter(p => p.name !== item.name || p.version !== item.version);
        db.projects.push(item);
      }
      
      db.lastUpdated = new Date().toISOString();
      await FileManager.ensureDir(path.dirname(this.METADATA_FILE));
      await FileManager.writeJSON(this.METADATA_FILE, db);
    } catch (error) {
      console.error(`Failed to track installation: ${error}`);
    }
  }

  static async getDatabase(): Promise<InstalledDatabase> {
    try {
      if (await FileManager.exists(this.METADATA_FILE)) {
        return await FileManager.readJSON(this.METADATA_FILE);
      }
    } catch (error) {
      console.error(`Failed to read metadata: ${error}`);
    }
    
    return {
      packages: [],
      projects: [],
      lastUpdated: new Date().toISOString()
    };
  }

  static async getInstalledPackages(): Promise<InstalledItem[]> {
    const db = await this.getDatabase();
    return db.packages;
  }

  static async getInstalledProjects(): Promise<InstalledItem[]> {
    const db = await this.getDatabase();
    return db.projects;
  }

  static async isInstalled(name: string, type: 'package' | 'project'): Promise<InstalledItem | null> {
    const db = await this.getDatabase();
    const items = type === 'package' ? db.packages : db.projects;
    return items.find(item => item.name === name) || null;
  }

  static async removeInstallation(name: string, type: 'package' | 'project'): Promise<boolean> {
    try {
      const db = await this.getDatabase();
      let found = false;
      
      if (type === 'package') {
        const beforeLength = db.packages.length;
        db.packages = db.packages.filter(item => item.name !== name);
        found = beforeLength > db.packages.length;
      } else {
        const beforeLength = db.projects.length;
        db.projects = db.projects.filter(item => item.name !== name);
        found = beforeLength > db.projects.length;
      }
      
      if (found) {
        db.lastUpdated = new Date().toISOString();
        await FileManager.writeJSON(this.METADATA_FILE, db);
      }
      
      return found;
    } catch (error) {
      console.error(`Failed to remove installation: ${error}`);
      return false;
    }
  }

  static async getOutdatedPackages(availableVersions: Map<string, string[]>): Promise<{ name: string; current: string; latest: string }[]> {
    const installed = await this.getInstalledPackages();
    const outdated: { name: string; current: string; latest: string }[] = [];
    
    for (const pkg of installed) {
      const versions = availableVersions.get(pkg.name);
      if (versions && versions.length > 0) {
        const latest = versions[0]; // Assuming first is latest after sorting
        if (pkg.version !== latest) {
          outdated.push({
            name: pkg.name,
            current: pkg.version,
            latest
          });
        }
      }
    }
    
    return outdated;
  }
}
