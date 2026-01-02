import * as fs from 'fs-extra';
import * as path from 'path';
import * as os from 'os';

export interface AuthOptions {
  owner?: string;
}

export interface PrivateKeyAuth {
  type: 'rsa' | 'ed25519';
  keyPath: string;
}

export class AuthManager {
  private configDir: string;
  private keychainFile: string;
  
  constructor() {
    this.configDir = path.join(os.homedir(), '.config', 'zeusvolume');
    this.keychainFile = path.join(this.configDir, 'tokens.json');
    this.ensureConfigDir();
  }
  
  private ensureConfigDir(): void {
    fs.ensureDirSync(this.configDir);
  }
  
  async getStoredToken(owner?: string): Promise<string | null> {
    try {
      if (!fs.existsSync(this.keychainFile)) {
        return null;
      }
      
      const tokens = await fs.readJSON(this.keychainFile);
      
      if (owner && tokens[owner]) {
        return tokens[owner];
      }
      
      // Return first available token
      const keys = Object.keys(tokens);
      return keys.length > 0 ? tokens[keys[0]] : null;
    } catch {
      return null;
    }
  }
  
  async storeToken(owner: string, token: string): Promise<void> {
    try {
      let tokens: Record<string, string> = {};
      
      if (fs.existsSync(this.keychainFile)) {
        tokens = await fs.readJSON(this.keychainFile);
      }
      
      tokens[owner] = token;
      
      // Secure the file
      fs.writeJSONSync(this.keychainFile, tokens, { spaces: 2 });
      fs.chmodSync(this.keychainFile, 0o600);
    } catch (error) {
      throw new Error(`Failed to store token: ${error}`);
    }
  }
  
  async removeToken(owner: string): Promise<void> {
    try {
      if (!fs.existsSync(this.keychainFile)) {
        return;
      }
      
      const tokens = await fs.readJSON(this.keychainFile);
      delete tokens[owner];
      fs.writeJSONSync(this.keychainFile, tokens, { spaces: 2 });
    } catch (error) {
      console.error(`Failed to remove token: ${error}`);
    }
  }
  
  async loadPrivateKey(keyPath: string): Promise<PrivateKeyAuth | null> {
    try {
      if (!fs.existsSync(keyPath)) {
        throw new Error(`Private key not found: ${keyPath}`);
      }
      
      const keyContent = fs.readFileSync(keyPath, 'utf-8');
      
      // Determine key type
      let type: 'rsa' | 'ed25519' = 'rsa';
      if (keyContent.includes('ED25519') || keyContent.includes('ecdsa-sha2-nistp256')) {
        type = 'ed25519';
      }
      
      // Validate key format
      if (!this.isValidPrivateKey(keyContent)) {
        throw new Error('Invalid private key format');
      }
      
      // Store key reference (not the content itself for security)
      await this.storePrivateKeyRef(keyPath, type);
      
      return { type, keyPath };
    } catch (error) {
      throw new Error(`Failed to load private key: ${error}`);
    }
  }
  
  private async storePrivateKeyRef(keyPath: string, type: 'rsa' | 'ed25519'): Promise<void> {
    const keysFile = path.join(this.configDir, 'keys.json');
    let keys: Record<string, { path: string; type: string }> = {};
    
    if (fs.existsSync(keysFile)) {
      keys = await fs.readJSON(keysFile);
    }
    
    const keyId = path.basename(keyPath);
    keys[keyId] = { path: keyPath, type };
    
    fs.writeJSONSync(keysFile, keys, { spaces: 2 });
    fs.chmodSync(keysFile, 0o600);
  }
  
  private isValidPrivateKey(content: string): boolean {
    // Check for common private key markers
    const markers = [
      '-----BEGIN OPENSSH PRIVATE KEY-----',
      '-----BEGIN RSA PRIVATE KEY-----',
      '-----BEGIN DSA PRIVATE KEY-----',
      '-----BEGIN EC PRIVATE KEY-----',
      '-----BEGIN PRIVATE KEY-----'
    ];
    
    return markers.some(marker => content.includes(marker));
  }
  
  async getGitHubCLI(): Promise<string | null> {
    try {
      // Try to use gh auth token
      const { execSync } = require('child_process');
      
      // Check if gh is installed
      try {
        execSync('which gh', { stdio: 'ignore' });
      } catch {
        return null;
      }
      
      // Get auth status
      const output = execSync('gh auth token', { encoding: 'utf-8' }).trim();
      
      if (output && output.length > 0) {
        return output;
      }
      
      return null;
    } catch {
      return null;
    }
  }
  
  async authenticateWithPAT(token: string): Promise<boolean> {
    try {
      const { Octokit } = require('@octokit/rest');
      const octokit = new Octokit({ auth: token });
      
      // Verify token is valid
      await octokit.users.getAuthenticated();
      return true;
    } catch {
      return false;
    }
  }
  
  async removeAllTokens(): Promise<void> {
    if (fs.existsSync(this.keychainFile)) {
      fs.unlinkSync(this.keychainFile);
    }
  }
  
  getConfigDir(): string {
    return this.configDir;
  }
}
