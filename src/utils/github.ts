// import { fetch } from 'undici';
import * as fs from 'fs-extra';
import * as path from 'path';
import { execSync } from 'child_process';
import { FileManager } from './file-manager';

const REPO_OWNER = 'matii34';
const REPO_NAME = 'ZEUS-PM';
const BRANCH = 'main'; // or master, usually main nowadays
const API_BASE = `https://api.github.com/repos/${REPO_OWNER}/${REPO_NAME}`;

export interface GitHubContent {
  name: string;
  path: string;
  sha: string;
  size: number;
  url: string;
  html_url: string;
  git_url: string;
  download_url: string | null;
  type: 'file' | 'dir';
  _links: {
    self: string;
    git: string;
    html: string;
  };
}

export interface GitHubTreeItem {
  path: string;
  mode: string;
  type: 'blob' | 'tree';
  sha: string;
  size?: number;
  url: string;
}

export interface GitHubTree {
  sha: string;
  url: string;
  tree: GitHubTreeItem[];
  truncated: boolean;
}

export class GitHub {
  static async fetchContents(pathPath: string = ''): Promise<GitHubContent[]> {
    const url = `${API_BASE}/contents/${pathPath}`;
    try {
      const response = await fetch(url, {
        headers: {
            'User-Agent': 'Zeus-PM-CLI'
        }
      });
      
      if (!response.ok) {
        throw new Error(`GitHub API Error: ${response.status} ${response.statusText}`);
      }

      const data = await response.json();
      if (!Array.isArray(data)) {
         // It might be a file info if path points to a file
         return [data as GitHubContent];
      }
      return data as GitHubContent[];
    } catch (error) {
      console.error(`Failed to fetch from GitHub: ${url}`, error);
      throw error;
    }
  }

  static async fetchTreeRecursive(sha: string = BRANCH): Promise<GitHubTree> {
    const url = `${API_BASE}/git/trees/${sha}?recursive=1`;
    try {
      const response = await fetch(url, {
        headers: {
            'User-Agent': 'Zeus-PM-CLI'
        }
      });
      
      if (!response.ok) {
         throw new Error(`GitHub API Error: ${response.status} ${response.statusText}`);
      }
      
      return await response.json() as GitHubTree;
    } catch (error) {
      console.error(`Failed to fetch tree from GitHub: ${url}`, error);
      throw error;
    }
  }

  static async downloadPackage(remotePath: string, localPath: string): Promise<void> {
    // remotePath example: packages/git/git-v2.40.0
    // localPath example: /home/user/zeus/packages/git/git-v2.40.0 (or wherever we install to)

    // Using git sparse-checkout to download specific directory
    // This is more robust than recursive API calls for "Download/clone" requirement
    
    const tempDir = path.join(process.cwd(), '.zeus-temp-' + Date.now());
    await FileManager.ensureDir(tempDir);

    try {
        console.log(`Downloading from ${remotePath}...`);
        
        // Initialize git
        execSync(`git init`, { cwd: tempDir, stdio: 'ignore' });
        execSync(`git remote add origin https://github.com/${REPO_OWNER}/${REPO_NAME}.git`, { cwd: tempDir, stdio: 'ignore' });
        
        // Enable sparse checkout
        execSync(`git config core.sparseCheckout true`, { cwd: tempDir, stdio: 'ignore' });
        
        // Set sparse checkout path
        // We need to write the path to .git/info/sparse-checkout
        const sparseCheckoutPath = path.join(tempDir, '.git', 'info', 'sparse-checkout');
        await fs.writeFile(sparseCheckoutPath, remotePath);
        
        // Pull
        execSync(`git pull origin ${BRANCH} --depth 1`, { cwd: tempDir, stdio: 'ignore' });

        // Move files
        const downloadedPath = path.join(tempDir, remotePath);
        
        if (await FileManager.exists(downloadedPath)) {
             await FileManager.ensureDir(path.dirname(localPath));
             await FileManager.copyDir(downloadedPath, localPath);
        } else {
            throw new Error(`Path ${remotePath} not found in repo`);
        }

    } catch (error) {
        console.error("Git download failed:", error);
        throw error;
    } finally {
        await FileManager.removeDir(tempDir);
    }
  }
}
