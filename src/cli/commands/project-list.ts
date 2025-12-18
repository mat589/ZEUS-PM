import * as path from 'path';
import chalk from 'chalk';
import { VersionParser } from '../../utils/version-parser';
import { GitHub } from '../../utils/github';

interface ProjectInfo {
  name: string;
  description: string;
  versions: Array<{version: string, fullName: string}>;
  latest: string;
}

export async function projectListCommand(projectName?: string): Promise<void> {
  try {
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
  console.log(chalk.cyan('🔄 Fetching projects from GitHub...'));

  try {
    const tree = await GitHub.fetchTreeRecursive();
    
    // Map: projectName -> Set of {version, fullName}
    const projectVersions = new Map<string, Array<{version: string, fullName: string}>>();

    // Parse tree
    for (const item of tree.tree) {
        if (!item.path.startsWith('projects/')) continue;
        
        const parts = item.path.split('/');
        // We expect: projects/projectName/versionFolder
        if (parts.length === 3 && item.type === 'tree') {
            const projName = parts[1];
            const verFolder = parts[2]; // e.g. matin-v1
            
            const version = VersionParser.extractVersionFromFolder(verFolder, projName);
            if (version && VersionParser.isValidVersion(version)) {
                if (!projectVersions.has(projName)) {
                    projectVersions.set(projName, []);
                }
                projectVersions.get(projName)!.push({
                    version,
                    fullName: verFolder
                });
            }
        }
    }
    
    const projectInfos: ProjectInfo[] = [];

    for (const [name, versions] of projectVersions.entries()) {
        if (versions.length === 0) continue;
        
        // Sort versions
        versions.sort((a, b) => VersionParser.compareVersions(b.version, a.version));
        const latest = versions[0].fullName;
        
        projectInfos.push({
            name,
            description: 'Project template',
            versions,
            latest
        });
    }

    // Sort projects alphabetically
    projectInfos.sort((a, b) => a.name.localeCompare(b.name));

    console.log(chalk.cyan(`\n📁 Available Projects:\n`));
    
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

  } catch (error) {
    console.error(chalk.red("Failed to fetch projects from GitHub."));
    console.error(error);
    throw error;
  }
}

async function listProjectVersions(projectName: string): Promise<void> {
  console.log(chalk.cyan(`🔄 Fetching versions for ${projectName}...`));

  const projectInfo = await getProjectInfo(projectName);
  
  if (!projectInfo) {
    console.log(chalk.red(`❌ Project '${projectName}' not found.`));
    console.log(chalk.yellow('\nAvailable projects:'));
    await listAllProjects();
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
    const tree = await GitHub.fetchTreeRecursive();
    
    const versions: Array<{version: string, fullName: string}> = [];
    let description = 'Project template';
    let latest = '';
    
    const prefix = `projects/${projectName}/`;

    for (const item of tree.tree) {
        if (!item.path.startsWith(prefix)) continue;
        
        const parts = item.path.split('/');
        // projects/proj/verFolder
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

    if (versions.length === 0) {
      return null;
    }

    // Sort versions (latest first)
    versions.sort((a, b) => VersionParser.compareVersions(b.version, a.version));
    latest = versions[0].fullName;
    
    return {
      name: projectName,
      description,
      versions,
      latest
    };
  } catch (error) {
    return null;
  }
}
