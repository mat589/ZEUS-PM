import * as path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';
import { MetadataTracker } from '../../utils/metadata-tracker';
import { PathValidator } from '../../utils/path-validator';
import { GitHub } from '../../utils/github';

interface ProjectInstallOptions {
  path?: string;
}

export async function project_installCommand(projectName: string, options: ProjectInstallOptions = {}): Promise<void> {
  try {
    console.log(chalk.cyan(`\n📁 Installing project: ${projectName}`));
    
    console.log(chalk.cyan('🔄 Checking project availability on GitHub...'));

    // Get available versions
    const availableVersions = await getProjectVersions(projectName);
    if (availableVersions.length === 0) {
      console.log(chalk.red(`❌ Project '${projectName}' not found on GitHub.`));
      console.log(chalk.yellow('\nAvailable projects:'));
      await listAvailableProjects();
      return;
    }

    console.log(chalk.gray(`Found ${availableVersions.length} versions`));

    // Interactive version selection
    const { selectedVersion } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedVersion',
        message: 'Which version would you like to install?',
        choices: availableVersions.map(v => ({
          name: v.fullName,
          value: v.version
        }))
      }
    ]);

    // Custom path prompt
    let installPath = options.path;
    if (!installPath) {
      const { customPath } = await inquirer.prompt([
        {
          type: 'input',
          name: 'customPath',
          message: 'Where would you like to install? (e.g., C:\\projects\\matin or /home/user/projects/matin)',
          default: path.join(process.cwd(), projectName)
        }
      ]);
      installPath = customPath;
    }

    // Validate path
    const validation = PathValidator.validateInstallationPath(installPath!, projectName);
    if (!validation.isValid) {
      console.log(chalk.red(`❌ Invalid installation path:`));
      validation.errors.forEach(error => console.log(`  • ${error}`));
      return;
    }

    // Install the project
    await installProjectVersion(projectName, selectedVersion, validation.normalizedPath!);

  } catch (error) {
    console.error(chalk.red(`❌ Error installing project: ${error}`));
  }
}

async function listAvailableProjects(): Promise<void> {
  try {
    const tree = await GitHub.fetchTreeRecursive();
    const projects = new Set<string>();
    
    for (const item of tree.tree) {
        if (!item.path.startsWith('projects/')) continue;
        const parts = item.path.split('/');
        if (parts.length >= 2) {
            projects.add(parts[1]);
        }
    }

    const sortedProjects = Array.from(projects).sort();
    
    sortedProjects.forEach((project, index) => {
      console.log(`  ${index + 1}. ${chalk.cyan(project)}`);
    });

    console.log(chalk.gray(`\nTotal: ${sortedProjects.length} projects`));
  } catch (error) {
    console.error(`Error listing projects:`, error);
  }
}

async function getProjectVersions(projectName: string): Promise<Array<{version: string, fullName: string}>> {
  try {
    const tree = await GitHub.fetchTreeRecursive();
    
    const versions: Array<{version: string, fullName: string}> = [];
    const prefix = `projects/${projectName}/`;
    
    for (const item of tree.tree) {
        if (!item.path.startsWith(prefix)) continue;
        const parts = item.path.split('/');
        if (parts.length === 3 && item.type === 'tree') {
            const verFolder = parts[2];
            const version = VersionParser.extractVersionFromFolder(verFolder, projectName);
            if (version && VersionParser.isValidVersion(version)) {
                versions.push({
                    version,
                    fullName: verFolder
                });
            }
        }
    }

    // Sort versions (latest first)
    versions.sort((a, b) => VersionParser.compareVersions(b.version, a.version));
    
    return versions;
  } catch (error) {
    // console.error(`Error getting project versions:`, error);
    return [];
  }
}

async function installProjectVersion(projectName: string, version: string, installPath: string): Promise<void> {
  try {
    const versions = await getProjectVersions(projectName);
    const targetVer = versions.find(v => v.version === version);
    if (!targetVer) {
        throw new Error(`Version ${version} not found`);
    }

    const remotePath = `projects/${projectName}/${targetVer.fullName}`;
    const finalInstallPath = path.join(installPath, targetVer.fullName); // Append version folder to path
    
    // Ensure installation directory exists
    await FileManager.ensureDir(path.dirname(finalInstallPath));
    
    console.log(chalk.cyan(`⬇️  Downloading from GitHub (${remotePath})...`));
    
    // Download project files
    await GitHub.downloadPackage(remotePath, finalInstallPath);
    
    // Track installation
    const installedItem = {
      name: projectName,
      version,
      fullName: targetVer.fullName,
      installedPath: finalInstallPath,
      installationDate: new Date().toISOString(),
      type: 'project' as const
    };
    
    await MetadataTracker.trackInstallation(installedItem);
    
    console.log(chalk.green(`\n✅ ${targetVer.fullName} installed to ${finalInstallPath}`));
    console.log(chalk.cyan(`\n🎉 Installation completed successfully!`));
    console.log(chalk.yellow(`\nNext steps:`));
    console.log(`  cd ${finalInstallPath}`);
    console.log(`  npm install`);
    console.log(`  npm start`);
    
  } catch (error) {
    console.error(chalk.red(`❌ Failed to install project: ${error}`));
    throw error;
  }
}
