import * as path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';
import { MetadataTracker } from '../../utils/metadata-tracker';
import { PathValidator } from '../../utils/path-validator';

interface ProjectInstallOptions {
  path?: string;
}

export async function project_installCommand(projectName: string, options: ProjectInstallOptions = {}): Promise<void> {
  try {
    console.log(chalk.cyan(`\n📁 Installing project: ${projectName}`));
    
    // Check if project exists
    const projectDir = path.join(process.cwd(), 'projects', projectName);
    if (!await FileManager.exists(projectDir)) {
      console.log(chalk.red(`❌ Project '${projectName}' not found.`));
      console.log(chalk.yellow('\nAvailable projects:'));
      await listAvailableProjects();
      return;
    }

    // Get available versions
    const availableVersions = await getProjectVersions(projectName);
    if (availableVersions.length === 0) {
      console.log(chalk.red(`❌ No versions found for project '${projectName}'.`));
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

    // Validate path and create directories automatically
    const validation = await PathValidator.validateInstallationPath(installPath!);
    if (!validation.isValid) {
      console.log(chalk.red(`❌ Invalid installation path:`));
      validation.errors.forEach(error => console.log(`  • ${error}`));
      return;
    }

    console.log(chalk.green(`✓ Installation directory ready: ${validation.normalizedPath}`));

    // Install the project
    await installProjectVersion(projectName, selectedVersion, validation.normalizedPath!);

  } catch (error) {
    console.error(chalk.red(`❌ Error installing project: ${error}`));
  }
}

async function listAvailableProjects(): Promise<void> {
  try {
    const projectsDir = path.join(process.cwd(), 'projects');
    const fs = require('fs-extra');
    
    if (!await FileManager.exists(projectsDir)) {
      console.log(chalk.yellow('No projects directory found.'));
      return;
    }

    const projectDirs = await fs.readdir(projectsDir);
    const projects: string[] = [];

    for (const projectName of projectDirs) {
      const projectPath = path.join(projectsDir, projectName);
      const stat = await fs.stat(projectPath);
      
      if (stat.isDirectory()) {
        projects.push(projectName);
      }
    }

    projects.sort();
    
    projects.forEach((project, index) => {
      console.log(`  ${index + 1}. ${chalk.cyan(project)}`);
    });

    console.log(chalk.gray(`\nTotal: ${projects.length} projects`));
  } catch (error) {
    console.error(`Error listing projects:`, error);
  }
}

async function getProjectVersions(projectName: string): Promise<Array<{version: string, fullName: string}>> {
  try {
    const projectDir = path.join(process.cwd(), 'projects', projectName);
    const fs = require('fs-extra');
    const dirs = await fs.readdir(projectDir);
    
    const versions: Array<{version: string, fullName: string}> = [];
    
    for (const dir of dirs) {
      const dirPath = path.join(projectDir, dir);
      const stat = await fs.stat(dirPath);
      
      if (stat.isDirectory()) {
        const version = VersionParser.extractVersionFromFolder(dir, projectName);
        if (version && VersionParser.isValidVersion(version)) {
          versions.push({
            version,
            fullName: `${projectName}-${version}`
          });
        }
      }
    }

    // Sort versions (latest first)
    versions.sort((a, b) => VersionParser.compareVersions(b.version, a.version));
    
    return versions;
  } catch (error) {
    console.error(`Error getting project versions:`, error);
    return [];
  }
}

async function installProjectVersion(projectName: string, version: string, installPath: string): Promise<void> {
  try {
    const sourceDir = path.join(process.cwd(), 'projects', projectName, `${projectName}-${version}`);
    const finalInstallPath = path.join(installPath, `${projectName}-${version}`);
    
    // Ensure installation directory exists
    await FileManager.ensureDir(path.dirname(finalInstallPath));
    
    // Copy project files
    await FileManager.copyDir(sourceDir, finalInstallPath);
    
    // Track installation
    const installedItem = {
      name: projectName,
      version,
      fullName: `${projectName}-${version}`,
      installedPath: finalInstallPath,
      installationDate: new Date().toISOString(),
      type: 'project' as const
    };
    
    await MetadataTracker.trackInstallation(installedItem);
    
    console.log(chalk.green(`\n✅ ${projectName}-${version} installed to ${finalInstallPath}`));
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
