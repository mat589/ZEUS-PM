import * as path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';
import { MetadataTracker } from '../../utils/metadata-tracker';

interface InstallOptions {
  force?: boolean;
}

export async function installCommand(packageName: string, version?: string, options: InstallOptions = {}): Promise<void> {
  try {
    console.log(chalk.cyan(`\n📦 Installing package: ${packageName}`));
    
    if (version) {
      console.log(chalk.gray(`Version: ${version}`));
    }

    // Check if package exists
    const packageDir = path.join(process.cwd(), 'packages', packageName);
    if (!await FileManager.exists(packageDir)) {
      console.log(chalk.red(`❌ Package '${packageName}' not found.`));
      console.log(chalk.yellow('\nAvailable packages:'));
      return;
    }

    // Get available versions
    const availableVersions = await getPackageVersions(packageName);
    if (availableVersions.length === 0) {
      console.log(chalk.red(`❌ No versions found for package '${packageName}'.`));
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

    // Install the package
    await installPackageVersion(packageName, targetVersion);

  } catch (error) {
    console.error(chalk.red(`❌ Error installing package: ${error}`));
  }
}

async function getPackageVersions(packageName: string): Promise<string[]> {
  try {
    const packageDir = path.join(process.cwd(), 'packages', packageName);
    const versionDirs = await FileManager.ensureDir(packageDir);
    const fs = require('fs-extra');
    const dirs = await fs.readdir(packageDir);
    
    const versions: string[] = [];
    
    for (const dir of dirs) {
      const dirPath = path.join(packageDir, dir);
      const stat = await fs.stat(dirPath);
      
      if (stat.isDirectory()) {
        const version = VersionParser.extractVersionFromFolder(dir, packageName);
        if (version && VersionParser.isValidVersion(version)) {
          versions.push(version);
        }
      }
    }

    // Sort versions (latest first)
    return VersionParser.sortVersions(versions);
  } catch (error) {
    console.error(`Error getting package versions:`, error);
    return [];
  }
}

async function installPackageVersion(packageName: string, version: string): Promise<void> {
  try {
    const sourceDir = path.join(process.cwd(), 'packages', packageName, `${packageName}-v${version}`);
    const installDir = path.join(process.cwd(), 'installed', packageName);
    
    // Create installation directory
    await FileManager.ensureDir(installDir);
    
    // Copy package files
    await FileManager.copyDir(sourceDir, installDir);
    
    // Track installation
    const installedItem = {
      name: packageName,
      version,
      fullName: `${packageName}-v${version}`,
      installedPath: installDir,
      installationDate: new Date().toISOString(),
      type: 'package' as const
    };
    
    await MetadataTracker.trackInstallation(installedItem);
    
    console.log(chalk.green(`\n✅ Successfully installed ${packageName} v${version}`));
    console.log(chalk.gray(`Installed to: ${installDir}`));
    console.log(chalk.yellow(`\nUsage: cd ${installDir} && ${packageName} --help`));
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to install package: ${error}`));
    throw error;
  }
}
