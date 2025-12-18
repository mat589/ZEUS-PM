import chalk from 'chalk';
import { MetadataTracker } from '../../utils/metadata-tracker';

export async function installedCommand(): Promise<void> {
  try {
    console.log(chalk.cyan('\n📦 Installed Packages:\n'));
    
    const installedPackages = await MetadataTracker.getInstalledPackages();
    
    if (installedPackages.length === 0) {
      console.log(chalk.yellow('No packages installed.'));
    } else {
      installedPackages.forEach((pkg, index) => {
        const number = chalk.gray(`${index + 1}.`);
        const name = chalk.cyan(pkg.name);
        const version = chalk.yellow(pkg.version);
        const path = chalk.gray(pkg.installedPath);
        const date = new Date(pkg.installationDate).toLocaleDateString();
        
        console.log(`${number} ${name} v${version}`);
        console.log(`    Path: ${path}`);
        console.log(`    Installed: ${date}`);
        console.log();
      });
      
      console.log(chalk.gray(`Total: ${installedPackages.length} packages installed`));
    }
    
    console.log(chalk.cyan('\n📁 Installed Projects:\n'));
    
    const installedProjects = await MetadataTracker.getInstalledProjects();
    
    if (installedProjects.length === 0) {
      console.log(chalk.yellow('No projects installed.'));
    } else {
      installedProjects.forEach((project, index) => {
        const number = chalk.gray(`${index + 1}.`);
        const name = chalk.cyan(project.name);
        const version = chalk.yellow(project.version);
        const path = chalk.gray(project.installedPath);
        const date = new Date(project.installationDate).toLocaleDateString();
        
        console.log(`${number} ${project.fullName}`);
        console.log(`    Path: ${path}`);
        console.log(`    Installed: ${date}`);
        console.log();
      });
      
      console.log(chalk.gray(`Total: ${installedProjects.length} projects installed`));
    }
    
    console.log();
    
  } catch (error) {
    console.error(chalk.red(`❌ Error listing installed items: ${error}`));
  }
}
