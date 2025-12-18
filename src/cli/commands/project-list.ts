import * as path from 'path';
import chalk from 'chalk';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';

interface ProjectInfo {
  name: string;
  description: string;
  versions: Array<{version: string, fullName: string}>;
  latest: string;
}

export async function projectListCommand(projectName?: string): Promise<void> {
  try {
    const projectsDir = path.join(process.cwd(), 'projects');
    
    if (!await FileManager.exists(projectsDir)) {
      console.log(chalk.yellow('⚠️  Projects directory not found. No projects available.'));
      return;
    }

    if (projectName) {
      // List versions for specific project
      await listProjectVersions(projectName);
    } else {
      // List all projects
      await listAllProjects();
    }
  } catch (error) {
    console.error(chalk.red(`❌ Error listing projects: ${error}`));
  }
}

async function listAllProjects(): Promise<void> {
  const projectsDir = path.join(process.cwd(), 'projects');
  const fs = require('fs-extra');
  const projectDirs = await fs.readdir(projectsDir);
  
  const projectInfos: ProjectInfo[] = [];
  
  for (const projectDir of projectDirs) {
    const projectPath = path.join(projectsDir, projectDir);
    const stat = await fs.stat(projectPath);
    
    if (stat.isDirectory()) {
      const projectInfo = await getProjectInfo(projectDir);
      if (projectInfo) {
        projectInfos.push(projectInfo);
      }
    }
  }

  // Sort projects alphabetically
  projectInfos.sort((a, b) => a.name.localeCompare(b.name));

  console.log(chalk.cyan('\n📁 Available Projects:\n'));
  
  if (projectInfos.length === 0) {
    console.log(chalk.yellow('No projects found.'));
    return;
  }

  projectInfos.forEach((project, index) => {
    const number = chalk.gray(`${index + 1}.`);
    const name = chalk.cyan(project.name);
    const versions = chalk.yellow(`${project.versions.length} versions`);
    
    console.log(`${number} ${name} ${versions}`);
    
    // Show latest version
    console.log(`    Latest: ${chalk.green(project.latest)}`);
    console.log();
  });

  console.log(chalk.gray(`Total: ${projectInfos.length} projects`));
  console.log(chalk.gray('Use "zeus project list <project-name>" to see specific versions.\n'));
}

async function listProjectVersions(projectName: string): Promise<void> {
  const projectDir = path.join(process.cwd(), 'projects', projectName);
  
  if (!await FileManager.exists(projectDir)) {
    console.log(chalk.red(`❌ Project '${projectName}' not found.`));
    console.log(chalk.yellow('\nAvailable projects:'));
    await listAllProjects();
    return;
  }

  const projectInfo = await getProjectInfo(projectName);
  if (!projectInfo) {
    console.log(chalk.red(`❌ Could not load project info for '${projectName}'.`));
    return;
  }

  console.log(chalk.cyan(`\n📁 Available versions of ${projectName}:`));
  console.log(chalk.gray(`Description: ${projectInfo.description}\n`));

  if (projectInfo.versions.length === 0) {
    console.log(chalk.yellow('No versions found.'));
    return;
  }

  projectInfo.versions.forEach((version, index) => {
    const number = chalk.gray(`${index + 1}.`);
    const versionText = version.fullName === projectInfo.latest 
      ? chalk.green(`${version.fullName} (latest)`) 
      : chalk.white(version.fullName);
    
    console.log(`${number} ${versionText}`);
  });

  console.log(chalk.gray(`\nTotal: ${projectInfo.versions.length} versions`));
  console.log(chalk.yellow(`\nInstall with: zeus project install ${projectName}\n`));
}

async function getProjectInfo(projectName: string): Promise<ProjectInfo | null> {
  try {
    const projectDir = path.join(process.cwd(), 'projects', projectName);
    const fs = require('fs-extra');
    const versionDirs = await fs.readdir(projectDir);
    
    const versions: Array<{version: string, fullName: string}> = [];
    let description = 'Project template';
    let latest = '';
    
    for (const versionDir of versionDirs) {
      const versionPath = path.join(projectDir, versionDir);
      const stat = await fs.stat(versionPath);
      
      if (stat.isDirectory()) {
        const version = VersionParser.extractVersionFromFolder(versionDir, projectName);
        if (version && VersionParser.isValidVersion(version)) {
          versions.push({
            version,
            fullName: `${projectName}-${version}`
          });
        }
        
        // Load project info from latest version
        if (!latest || VersionParser.isNewerVersion(latest, version || '')) {
          latest = `${projectName}-${version}`;
          
          // Try to read package.json for more info
          const packageJsonPath = path.join(versionPath, 'package.json');
          if (await FileManager.exists(packageJsonPath)) {
            try {
              const packageJson = await FileManager.readJSON(packageJsonPath);
              description = packageJson.description || description;
            } catch (error) {
              // Use defaults
            }
          }
        }
      }
    }

    if (versions.length === 0) {
      return null;
    }

    // Sort versions (latest first)
    versions.sort((a, b) => VersionParser.compareVersions(b.version, a.version));
    
    return {
      name: projectName,
      description,
      versions,
      latest: versions[0].fullName
    };
  } catch (error) {
    console.error(`Error loading project info for ${projectName}:`, error);
    return null;
  }
}
