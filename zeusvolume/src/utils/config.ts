import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';

export interface Config {
  defaultBranch: string;
  commitMessage: string;
  cacheTimeout: number;
  authMethod: 'token' | 'key' | 'gh';
  token?: string;
}

class ConfigManager {
  private configDir: string;
  private configFile: string;
  
  constructor() {
    this.configDir = path.join(os.homedir(), '.config', 'zeusvolume');
    this.configFile = path.join(this.configDir, 'config.json');
    this.ensureConfigDir();
  }
  
  private ensureConfigDir(): void {
    fs.ensureDirSync(this.configDir);
  }
  
  getConfig(): Config {
    try {
      if (fs.existsSync(this.configFile)) {
        return fs.readJSONSync(this.configFile);
      }
    } catch {
      // Ignore errors
    }
    
    // Default config
    return {
      defaultBranch: 'main',
      commitMessage: 'Update via ZeusVolume',
      cacheTimeout: 5000,
      authMethod: 'token'
    };
  }
  
  saveConfig(config: Config): void {
    fs.writeJSONSync(this.configFile, config, { spaces: 2 });
    fs.chmodSync(this.configFile, 0o600);
  }
  
  getDefaultBranch(): string {
    const config = this.getConfig();
    return config.defaultBranch;
  }
  
  setDefaultBranch(branch: string): void {
    const config = this.getConfig();
    config.defaultBranch = branch;
    this.saveConfig(config);
  }
  
  getDefaultCommitMessage(): string {
    const config = this.getConfig();
    return config.commitMessage;
  }
  
  setDefaultCommitMessage(message: string): void {
    const config = this.getConfig();
    config.commitMessage = message;
    this.saveConfig(config);
  }
  
  getCacheTimeout(): number {
    const config = this.getConfig();
    return config.cacheTimeout;
  }
  
  setCacheTimeout(timeout: number): void {
    const config = this.getConfig();
    config.cacheTimeout = timeout;
    this.saveConfig(config);
  }
}

export const configManager = new ConfigManager();
