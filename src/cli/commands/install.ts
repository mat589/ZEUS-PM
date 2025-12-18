import * as path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';
import { MetadataTracker } from '../../utils/metadata-tracker';
import { GitHub } from '../../utils/github';

interface InstallOptions {
  force?: boolean;
}

export async function installCommand(packageName: string, version?: string, options: InstallOptions = {}): Promise<void> {
  try {
    console.log(chalk.cyan(`\n📦 Installing package: ${packageName}`));
    
    if (version) {
      console.log(chalk.gray(`Version: ${version}`));
    }

    console.log(chalk.cyan('🔄 Checking package availability on GitHub...'));

    // Get available versions from GitHub
    const availableVersions = await getPackageVersions(packageName);
    if (availableVersions.length === 0) {
      console.log(chalk.red(`❌ Package '${packageName}' not found on GitHub.`));
      return;
    }

    // Determine version to install
    let targetVersion: string;
    if (version) {
      if (!availableVersions.includes(version)) {
        console.log(chalk.red(`❌ Version '${version}' not found for package '${packageName}'.`));
        console.log(chalk.yellow('\nAvailable versions:'));
        availableVersions.forEach((v, index) => {
          console.log(`  ${index + 1}. ${v}`);
        });
        return;
      }
      targetVersion = version;
    } else {
      // Install latest version
      targetVersion = availableVersions[0]; // Assuming first is latest after sorting
      console.log(chalk.yellow(`Installing latest version: ${targetVersion}`));
    }

    // Check if already installed
    const existing = await MetadataTracker.isInstalled(packageName, 'package');
    if (existing && !options.force) {
      console.log(chalk.yellow(`⚠️  Package '${packageName}' is already installed.`));
      const { action } = await inquirer.prompt([
        {
          type: 'list',
          name: 'action',
          message: 'What would you like to do?',
          choices: ['Reinstall', 'Cancel']
        }
      ]);

      if (action === 'Cancel') {
        console.log(chalk.gray('Installation cancelled.'));
        return;
      }
    }

    // Ask for installation path
    const { installPath } = await inquirer.prompt([
      {
        type: 'input',
        name: 'installPath',
        message: 'Where do you want to install this package?',
        default: path.join(process.cwd(), 'installed', packageName)
      }
    ]);

    // Install the package
    await installPackageVersion(packageName, targetVersion, installPath);

  } catch (error) {
    console.error(chalk.red(`❌ Error installing package: ${error}`));
  }
}

async function getPackageVersions(packageName: string): Promise<string[]> {
  try {
    const tree = await GitHub.fetchTreeRecursive();
    
    const versions: string[] = [];
    const prefix = `packages/${packageName}/`;
    
    for (const item of tree.tree) {
        if (!item.path.startsWith(prefix)) continue;
        
        const parts = item.path.split('/');
        // packages/pkg/verFolder
        if (parts.length === 3 && item.type === 'tree') {
            const verFolder = parts[2];
            const version = VersionParser.extractVersionFromFolder(verFolder, packageName);
            if (version && VersionParser.isValidVersion(version)) {
                versions.push(version);
            }
        }
    }

    // Sort versions (latest first)
    return VersionParser.sortVersions(versions);
  } catch (error) {
    console.error(`Error getting package versions from GitHub:`, error);
    return [];
  }
}

async function installPackageVersion(packageName: string, version: string, installPath: string): Promise<void> {
  try {
    // We need to match the folder name in GitHub exactly
    const tree = await GitHub.fetchTreeRecursive();
    
    const prefix = `packages/${packageName}/`;
    let targetDirName = '';

    for (const item of tree.tree) {
        if (!item.path.startsWith(prefix)) continue;
        
        const parts = item.path.split('/');
        if (parts.length === 3 && item.type === 'tree') {
            const verFolder = parts[2];
            const v = VersionParser.extractVersionFromFolder(verFolder, packageName);
            if (v === version) {
                targetDirName = verFolder;
                break;
            }
        }
    }

    if (!targetDirName) {
        throw new Error(`Could not find folder for version ${version}`);
    }

    const remotePath = `packages/${packageName}/${targetDirName}`;
    
    // Create installation directory
    await FileManager.ensureDir(installPath);
    
    console.log(chalk.cyan(`⬇️  Downloading from GitHub (${remotePath})...`));

    // Download package files
    await GitHub.downloadPackage(remotePath, installPath);
    
    // Track installation
    const installedItem = {
      name: packageName,
      version,
      fullName: targetDirName,
      installedPath: installPath,
      installationDate: new Date().toISOString(),
      type: 'package' as const
    };
    
    await MetadataTracker.trackInstallation(installedItem);
    
    console.log(chalk.green(`\n✅ Successfully installed ${packageName} v${version}`));
    console.log(chalk.gray(`Installed to: ${installPath}`));
    console.log(chalk.yellow(`\nUsage: cd ${installPath} && ${packageName} --help`));
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to install package: ${error}`));
    throw error;
  }
}
