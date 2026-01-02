import { Octokit } from '@octokit/rest';

export interface GitHubAPIOptions {
  owner: string;
  repo: string;
  token?: string;
}

export interface RepositoryInfo {
  full_name: string;
  description: string | null;
  default_branch: string;
  private: boolean;
  html_url: string;
}

export interface FileContent {
  name: string;
  path: string;
  type: 'file' | 'dir';
  content?: string;
  sha: string;
  size: number;
  url: string;
}

export interface CommitInfo {
  sha: string;
  message: string;
  author: string;
  date: string;
}

export class GitHubAPI {
  private owner: string;
  private repo: string;
  private octokit: Octokit;
  
  constructor(options: GitHubAPIOptions) {
    this.owner = options.owner;
    this.repo = options.repo;
    
    const octokitOptions: any = {
      userAgent: 'zeusvolume/1.0'
    };
    
    if (options.token) {
      octokitOptions.auth = options.token;
    }
    
    this.octokit = new Octokit(octokitOptions);
  }
  
  async getRepositoryInfo(): Promise<RepositoryInfo> {
    const { data } = await this.octokit.repos.get({
      owner: this.owner,
      repo: this.repo
    });
    
    return {
      full_name: data.full_name,
      description: data.description,
      default_branch: data.default_branch,
      private: data.private,
      html_url: data.html_url
    };
  }
  
  async isPrivateRepository(): Promise<boolean> {
    const info = await this.getRepositoryInfo();
    return info.private;
  }
  
  async getContents(path: string, ref?: string): Promise<FileContent[]> {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path,
        ref
      });
      
      if (Array.isArray(data)) {
        return data.map(item => this.mapContentItem(item));
      }
      
      return [{
        name: data.name,
        path: data.path,
        type: data.type as 'file' | 'dir',
        sha: data.sha,
        size: data.size,
        url: data.url
      }];
    } catch (error: any) {
      if (error.status === 404) {
        throw new Error(`Path not found: ${path}`);
      }
      throw error;
    }
  }
  
  async getFileContent(path: string, ref?: string): Promise<string> {
    const { data } = await this.octokit.repos.getContent({
      owner: this.owner,
      repo: this.repo,
      path,
      ref
    });
    
    if (Array.isArray(data)) {
      throw new Error(`Path is a directory: ${path}`);
    }
    
    if (data.type !== 'file') {
      throw new Error(`Path is not a file: ${path}`);
    }
    
    if ('content' in data && data.content) {
      return Buffer.from(data.content, 'base64').toString('utf-8');
    }
    
    return '';
  }
  
  async createFile(
    path: string,
    content: string,
    message: string,
    branch?: string
  ): Promise<{ sha: string; commitSha: string }> {
    const { data } = await this.octokit.repos.createOrUpdateFileContents({
      owner: this.owner,
      repo: this.repo,
      path,
      message,
      content: Buffer.from(content).toString('base64'),
      branch
    });
    
    return {
      sha: data.content?.sha || '',
      commitSha: data.commit.sha || ''
    };
  }
  
  async updateFile(
    path: string,
    content: string,
    message: string,
    sha: string,
    branch?: string
  ): Promise<{ sha: string; commitSha: string }> {
    const { data } = await this.octokit.repos.createOrUpdateFileContents({
      owner: this.owner,
      repo: this.repo,
      path,
      message,
      content: Buffer.from(content).toString('base64'),
      sha,
      branch
    });
    
    return {
      sha: data.content?.sha || '',
      commitSha: data.commit.sha || ''
    };
  }
  
  async deleteFile(path: string, message: string, sha: string, branch?: string): Promise<void> {
    await this.octokit.repos.deleteFile({
      owner: this.owner,
      repo: this.repo,
      path,
      message,
      sha,
      branch
    });
  }
  
  async createDirectory(path: string, message: string, branch?: string): Promise<{ commitSha: string }> {
    const { data } = await this.octokit.repos.createOrUpdateFileContents({
      owner: this.owner,
      repo: this.repo,
      path: `${path}/.gitkeep`,
      message,
      content: Buffer.from('').toString('base64'),
      branch
    });
    
    return {
      commitSha: data.commit.sha || ''
    };
  }
  
  async getCommitHistory(path?: string, limit: number = 10): Promise<CommitInfo[]> {
    const commits = await this.octokit.repos.listCommits({
      owner: this.owner,
      repo: this.repo,
      path,
      per_page: limit
    });
    
    return commits.data.map(commit => ({
      sha: commit.sha,
      message: commit.commit.message,
      author: commit.commit.author?.name || 'Unknown',
      date: commit.commit.author?.date || ''
    }));
  }
  
  async getFileSha(path: string, ref?: string): Promise<string | null> {
    try {
      const { data } = await this.octokit.repos.getContent({
        owner: this.owner,
        repo: this.repo,
        path,
        ref
      });
      
      if (Array.isArray(data)) {
        return null;
      }
      
      return data.sha;
    } catch {
      return null;
    }
  }
  
  async getDefaultBranch(): Promise<string> {
    const info = await this.getRepositoryInfo();
    return info.default_branch;
  }
  
  private mapContentItem(item: any): FileContent {
    return {
      name: item.name,
      path: item.path,
      type: item.type as 'file' | 'dir',
      sha: item.sha,
      size: item.size,
      url: item.url
    };
  }
}
