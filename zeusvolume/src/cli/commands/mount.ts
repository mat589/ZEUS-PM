import * as path from 'path';
import * as fs from 'fs-extra';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { v4 as uuidv4 } from 'uuid';
import { GitHubAPI } from '../../github/api';
import { AuthManager } from '../../github/auth';
import { GitHubFS } from '../../fuse/github-fs';
import { MountManager } from '../../utils/mount-manager';
import { Logger } from '../../utils/logger';

interface MountOptions {
  token?: string;
  key?: string;
  message?: string;
  port?: string;
}

interface MountRecord {
  id: string;
  repo: string;
  mountPath: string;
  token?: string;
  branch: string;
  createdAt: Date;
  commitMessage: string;
}

export async function mountCommand(githubRepo: string, mountPath: string, options: MountOptions): Promise<void> {
  const logger = new Logger('mount');
  
  try {
    console.log(chalk.cyan('\n🔌 ZeusVolume - GitHub Filesystem Mounter\n'));
    
    const repoInfo = parseRepoArgument(githubRepo);
    if (!repoInfo) {
      console.error(chalk.red('❌ Invalid repository format. Use: owner/repo or https://github.com/owner/repo'));
      return;
    }
    
    console.log(`📂 Repository: ${chalk.cyan(`${repoInfo.owner}/${repoInfo.repo}`)}`);
    console.log(`📍 Mount point: ${chalk.cyan(mountPath)}\n`);
    
    if (await MountManager.isPathMounted(mountPath)) {
      console.error(chalk.red(`❌ Mount point '${mountPath}' is already in use`));
      return;
    }
    
    await fs.ensureDir(mountPath);
    
    const authManager = new AuthManager();
    let token = options.token;
    
    if (!token) {
      token = (await authManager.getStoredToken(repoInfo.owner)) || undefined;
    }
    
    if (!token && options.key) {
      const keyAuth = await authManager.loadPrivateKey(options.key);
      if (keyAuth) {
        console.log(chalk.green('✅ Private key loaded successfully'));
      }
    }
    
    if (!token) {
      const { authChoice } = await inquirer.prompt<{ authChoice: string }>([
        {
          type: 'list',
          name: 'authChoice',
          message: 'Choose authentication method:',
          choices: [
            { name: 'Personal Access Token (PAT)', value: 'pat' },
            { name: 'GitHub CLI (gh auth)', value: 'gh' },
            { name: 'Skip (for public repos)', value: 'none' }
          ]
        }
      ]);
      
      if (authChoice === 'pat') {
        const { patToken } = await inquirer.prompt<{ patToken: string }>([
          {
            type: 'password',
            name: 'patToken',
            message: 'Enter your GitHub Personal Access Token:',
            validate: (input: string) => input.length > 0 || 'Token is required'
          }
        ]);
        token = patToken;
        
        const { saveToken } = await inquirer.prompt<{ saveToken: boolean }>([
          {
            type: 'confirm',
            name: 'saveToken',
            message: 'Save token for future use?',
            default: false
          }
        ]);
        
        if (saveToken) {
          await authManager.storeToken(repoInfo.owner, token);
          console.log(chalk.green('✅ Token saved securely'));
        }
      } else if (authChoice === 'gh') {
        token = (await authManager.getGitHubCLI()) || undefined;
      }
    }
    
    const github = new GitHubAPI({
      owner: repoInfo.owner,
      repo: repoInfo.repo,
      token: token || undefined
    });
    
    console.log(chalk.gray('\n🔐 Verifying repository access...'));
    const isPrivate = await github.isPrivateRepository();
    
    if (isPrivate && !token) {
      console.error(chalk.red('❌ Repository is private. Authentication required.'));
      return;
    }
    
    const repoInfoData = await github.getRepositoryInfo();
    console.log(chalk.green(`✅ Access verified`));
    console.log(`   Repository: ${repoInfoData.full_name}`);
    console.log(`   Default branch: ${chalk.cyan(repoInfoData.default_branch)}`);
    console.log(`   Private: ${isPrivate ? chalk.yellow('Yes') : chalk.gray('No')}`);
    
    let commitMessage = options.message || 'Update via ZeusVolume';
    if (!options.message) {
      const { customMessage } = await inquirer.prompt<{ customMessage: string }>([
        {
          type: 'input',
          name: 'customMessage',
          message: 'Default commit message for changes:',
          default: commitMessage
        }
      ]);
      commitMessage = customMessage;
    }
    
    const mountId = uuidv4();
    const mountRecord: MountRecord = {
      id: mountId,
      repo: `${repoInfo.owner}/${repoInfo.repo}`,
      mountPath,
      token: token ? '***' : undefined,
      branch: repoInfoData.default_branch,
      createdAt: new Date(),
      commitMessage
    };
    
    await MountManager.saveMount(mountId, mountRecord);
    
    console.log(chalk.gray('\n🚀 Initializing FUSE filesystem...'));
    
    const fsInstance = new GitHubFS({
      github,
      mountPath,
      commitMessage,
      branch: repoInfoData.default_branch
    });
    
    if (!fsInstance.isAvailable()) {
      console.log(chalk.yellow('\n⚠️  FUSE bindings not available in this environment.'));
      console.log(chalk.gray('   This may be due to missing libfuse-dev package.'));
      console.log(chalk.gray('   On Debian/Ubuntu: sudo apt-get install libfuse-dev'));
      console.log(chalk.gray('   On macOS: Install macFUSE from https://osxfuse.github.io/'));
      console.log(chalk.gray('   On Windows: Install Dokany from https://dokan.dev/\n'));
      
      const { simulateMode } = await inquirer.prompt<{ simulateMode: boolean }>([
        {
          type: 'confirm',
          name: 'simulateMode',
          message: 'Run in simulation mode (mock filesystem, no actual mount)?',
          default: false
        }
      ]);
      
      if (!simulateMode) {
        console.log(chalk.red('❌ Mount cancelled. Please install FUSE development libraries.'));
        await MountManager.removeMount(mountId);
        return;
      }
    }
    
    await fsInstance.mount();
    
    MountManager.registerMount(mountId, fsInstance);
    
    console.log(chalk.green('\n✅ Repository mounted successfully!'));
    console.log(chalk.gray(`\n📁 Access your files at: ${chalk.cyan(mountPath)}`));
    console.log(chalk.gray('📝 Changes will be synced automatically to GitHub'));
    console.log(chalk.gray('\n🔒 To unmount, run: zeusvolume unmount <mount-path>\n'));
    
    process.on('SIGINT', async () => {
      console.log(chalk.yellow('\n\n⚠️  Received interrupt. Unmounting...'));
      await unmountMount(mountPath);
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      console.log(chalk.yellow('\n\n⚠️  Received terminate signal. Unmounting...'));
      await unmountMount(mountPath);
      process.exit(0);
    });
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Mount failed: ${error}`));
    logger.error('Mount error', error);
  }
}

function parseRepoArgument(repoArg: string): { owner: string; repo: string } | null {
  const httpsMatch = repoArg.match(/github\.com[\/:]([^\/]+)\/([^\/]+)/);
  if (httpsMatch) {
    const repo = httpsMatch[2].replace(/\.git$/, '');
    return { owner: httpsMatch[1], repo };
  }
  
  const pathMatch = repoArg.match(/^([^\/]+)\/([^\/]+)$/);
  if (pathMatch) {
    return { owner: pathMatch[1], repo: pathMatch[2] };
  }
  
  return null;
}

async function unmountMount(mountPath: string): Promise<void> {
  try {
    const mounts = MountManager.getAllMounts();
    const mountEntry = Object.entries(mounts).find(([, record]) => (record as any).mountPath === mountPath);
    
    if (mountEntry) {
      const [id] = mountEntry;
      const fsInstance = MountManager.getMount(id);
      if (fsInstance) {
        await fsInstance.unmount();
      }
      MountManager.removeMount(id);
      console.log(chalk.green('✅ Unmounted successfully'));
    }
  } catch (error) {
    console.error(chalk.red(`Error during unmount: ${error}`));
  }
}
