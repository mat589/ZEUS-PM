import * as path from 'path';
import chalk from 'chalk';
import inquirer from 'inquirer';
import { execSync } from 'child_process';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';

interface ProjectNewOptions {
  path?: string;
}

interface PackageJson {
  name: string;
  version: string;
  description?: string;
}

export async function project_newCommand(options: ProjectNewOptions = {}): Promise<void> {
  try {
    console.log(chalk.cyan('\n🚀 Zeus Project Upload - Smart Version Management\n'));

    // Step 1: Password verification
    const { password } = await inquirer.prompt([
      {
        type: 'password',
        name: 'password',
        message: 'Enter password:',
        mask: '*'
      }
    ]);

    if (password !== 'matin123') {
      console.log(chalk.red('❌ Incorrect password!'));
      return;
    }

    console.log(chalk.green('✓ Password verified\n'));

    // Step 2: Get project path
    let projectPath = options.path;
    if (!projectPath) {
      const { pathInput } = await inquirer.prompt([
        {
          type: 'input',
          name: 'pathInput',
          message: 'Enter path to your project:',
          default: process.cwd()
        }
      ]);
      projectPath = pathInput;
    }

    if (!projectPath) {
      console.log(chalk.red('❌ No project path provided'));
      return;
    }

    // Validate and resolve path
    const resolvedPath = path.resolve(projectPath);
    
    if (!await FileManager.exists(resolvedPath)) {
      console.log(chalk.red(`❌ Path does not exist: ${resolvedPath}`));
      return;
    }

    console.log(chalk.gray(`→ Path: ${resolvedPath}`));

    // Step 3: Read package.json
    console.log(chalk.yellow('📋 Reading package.json...'));
    const packageJson = await readPackageJson(resolvedPath);
    
    if (!packageJson) {
      console.log(chalk.red('❌ Failed to read package.json'));
      return;
    }
    
    if (!packageJson.name || !packageJson.version) {
      console.log(chalk.red('❌ package.json must contain both "name" and "version" fields'));
      return;
    }

    if (!VersionParser.isValidVersion(packageJson.version)) {
      console.log(chalk.red(`❌ Invalid version format: ${packageJson.version}`));
      return;
    }

    console.log(chalk.green(`✓ Project: ${packageJson.name} v${packageJson.version}`));
    console.log(chalk.gray(`  Description: ${packageJson.description || 'No description'}\n`));

    // Step 4: Smart version management
    await handleProjectUpload(packageJson, resolvedPath);

  } catch (error) {
    console.error(chalk.red(`❌ Error: ${error}`));
  }
}

async function readPackageJson(projectPath: string): Promise<PackageJson | null> {
  try {
    const packageJsonPath = path.join(projectPath, 'package.json');
    
    if (!await FileManager.exists(packageJsonPath)) {
      console.log(chalk.red('❌ package.json not found in project directory'));
      return null;
    }

    return await FileManager.readJSON(packageJsonPath);
  } catch (error) {
    console.log(chalk.red(`❌ Failed to read package.json: ${error}`));
    return null;
  }
}

async function handleProjectUpload(packageJson: PackageJson, projectPath: string): Promise<void> {
  const projectName = packageJson.name;
  const version = packageJson.version;
  const versionedFolderName = `${projectName}-v${version}`;
  
  const projectsDir = path.join(process.cwd(), 'projects');
  const projectDir = path.join(projectsDir, projectName);
  const versionDir = path.join(projectDir, versionedFolderName);

  // Check if project folder exists
  const projectExists = await FileManager.exists(projectDir);
  
  let existingVersions: string[] = [];
  
  if (projectExists) {
    // Get existing versions
    existingVersions = await getExistingVersions(projectDir, projectName);
    console.log(chalk.gray(`✓ Found existing project with ${existingVersions.length} version(s)`));
  }

  // Check if this specific version already exists
  const versionExists = await FileManager.exists(versionDir);
  
  if (versionExists) {
    // Reject duplicate version
    console.log(chalk.red(`\n❌ Version ${version} of ${projectName} already exists!`));
    console.log(chalk.yellow('\nAlready uploaded versions:'));
    existingVersions.forEach(v => console.log(`  • ${chalk.cyan(v)}`));
    console.log(chalk.yellow('\nPlease update the version in package.json and try again.'));
    return;
  }

  // Proceed with upload
  if (!projectExists) {
    console.log(chalk.green(`\n📁 Creating new project: ${projectName}`));
  } else {
    console.log(chalk.green(`\n📁 Adding new version to existing project: ${projectName}`));
  }

  // Ensure projects directory exists
  await FileManager.ensureDir(projectsDir);
  
  // Create project directory if needed
  if (!projectExists) {
    await FileManager.ensureDir(projectDir);
  }

  // Copy project files
  console.log(chalk.yellow('📦 Copying project files...'));
  await FileManager.copyDir(projectPath, versionDir);
  
  // Git operations
  await performGitOperations(projectName, version, !projectExists);

  // Success message
  if (!projectExists) {
    console.log(chalk.green(`\n✅ Project ${projectName} v${version} added!`));
  } else {
    console.log(chalk.green(`\n✅ New version ${projectName} v${version} added to existing project!`));
    console.log(chalk.cyan(`\nNow available: zeus project install ${projectName} (shows ${existingVersions.length + 1} versions)`));
  }

  console.log(chalk.gray(`\n📂 Location: ${versionDir}`));
}

async function getExistingVersions(projectDir: string, projectName: string): Promise<string[]> {
  try {
    const fs = require('fs-extra');
    const dirs = await fs.readdir(projectDir);
    const versions: string[] = [];
    
    for (const dir of dirs) {
      const dirPath = path.join(projectDir, dir);
      const stat = await fs.stat(dirPath);
      
      if (stat.isDirectory()) {
        const version = VersionParser.extractVersionFromFolder(dir, projectName);
        if (version && VersionParser.isValidVersion(version)) {
          versions.push(version);
        }
      }
    }
    
    // Sort versions (latest first)
    versions.sort((a, b) => VersionParser.compareVersions(b, a));
    return versions;
  } catch (error) {
    console.error(`Error getting existing versions:`, error);
    return [];
  }
}

async function performGitOperations(projectName: string, version: string, isNewProject: boolean): Promise<void> {
  try {
    // Add files to git
    execSync('git add .', { stdio: 'pipe' });
    
    // Create commit message
    const commitMessage = isNewProject 
      ? `Add project: ${projectName} v${version}`
      : `Add version: ${projectName} v${version} to existing project`;
    
    // Commit changes
    execSync(`git commit -m "${commitMessage}"`, { stdio: 'pipe' });
    
    console.log(chalk.gray(`✓ Git commit: ${commitMessage}`));
  } catch (error) {
    console.log(chalk.yellow('⚠️  Git operations failed (this is optional)'));
    // Continue without failing the upload
  }
}