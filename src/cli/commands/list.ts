import * as path from 'path';
import * as fs from 'fs-extra';
import chalk from 'chalk';
import { VersionParser } from '../../utils/version-parser';
import { FileManager } from '../../utils/file-manager';

interface PackageInfo {
  name: string;
  description: string;
  category: string;
  versions: string[];
  latest: string;
}

export async function listCommand(packageName?: string): Promise<void> {
  try {
    const packagesDir = path.join(process.cwd(), 'packages');
    
    if (!await FileManager.exists(packagesDir)) {
      console.log(chalk.yellow('⚠️  Packages directory not found. No packages available.'));
      return;
    }

    if (packageName) {
      // List versions for specific package
      await listPackageVersions(packageName);
    } else {
      // List all packages
      await listAllPackages();
    }
  } catch (error) {
    console.error(chalk.red(`❌ Error listing packages: ${error}`));
  }
}

async function listAllPackages(): Promise<void> {
  const packagesDir = path.join(process.cwd(), 'packages');
  const packageDirs = await fs.readdir(packagesDir);
  
  const packageInfos: PackageInfo[] = [];
  
  for (const packageDir of packageDirs) {
    const packagePath = path.join(packagesDir, packageDir);
    const stat = await fs.stat(packagePath);
    
    if (stat.isDirectory()) {
      const packageInfo = await getPackageInfo(packageDir);
      if (packageInfo) {
        packageInfos.push(packageInfo);
      }
    }
  }

  // Sort packages alphabetically
  packageInfos.sort((a, b) => a.name.localeCompare(b.name));

  console.log(chalk.cyan('\n📦 Available Packages (50+ libraries):\n'));
  
  if (packageInfos.length === 0) {
    console.log(chalk.yellow('No packages found.'));
    return;
  }

  packageInfos.forEach((pkg, index) => {
    const number = chalk.gray(`${index + 1}.`);
    const name = chalk.cyan(pkg.name);
    const versions = chalk.yellow(`${pkg.versions.length} versions`);
    const category = chalk.gray(`(${pkg.category})`);
    
    console.log(`${number} ${name} ${versions} ${category}`);
    
    // Show latest version
    console.log(`    Latest: ${chalk.green(pkg.latest)}`);
    console.log();
  });

  console.log(chalk.gray(`Total: ${packageInfos.length} packages`));
  console.log(chalk.gray('Use "zeus list <package-name>" to see specific versions.\n'));
}

async function listPackageVersions(packageName: string): Promise<void> {
  const packageDir = path.join(process.cwd(), 'packages', packageName);
  
  if (!await FileManager.exists(packageDir)) {
    console.log(chalk.red(`❌ Package '${packageName}' not found.`));
    console.log(chalk.yellow('\nAvailable packages:'));
    await listAllPackages();
    return;
  }

  const packageInfo = await getPackageInfo(packageName);
  if (!packageInfo) {
    console.log(chalk.red(`❌ Could not load package info for '${packageName}'.`));
    return;
  }

  console.log(chalk.cyan(`\n📦 Available versions of ${packageName}:`));
  console.log(chalk.gray(`Category: ${packageInfo.category}`));
  console.log(chalk.gray(`Description: ${packageInfo.description}\n`));

  if (packageInfo.versions.length === 0) {
    console.log(chalk.yellow('No versions found.'));
    return;
  }

  packageInfo.versions.forEach((version, index) => {
    const number = chalk.gray(`${index + 1}.`);
    const versionText = version === packageInfo.latest 
      ? chalk.green(`${version} (latest)`) 
      : chalk.white(version);
    
    console.log(`${number} ${versionText}`);
  });

  console.log(chalk.gray(`\nTotal: ${packageInfo.versions.length} versions`));
  console.log(chalk.yellow(`\nInstall with: zeus install ${packageName}`));
  console.log(chalk.yellow(`Or specific version: zeus install ${packageName} ${packageInfo.versions[packageInfo.versions.length - 1]}\n`));
}

async function getPackageInfo(packageName: string): Promise<PackageInfo | null> {
  try {
    const packageDir = path.join(process.cwd(), 'packages', packageName);
    const versionDirs = await fs.readdir(packageDir);
    
    const versions: string[] = [];
    let description = 'Package';
    let category = 'general';
    let latest = '';
    
    for (const versionDir of versionDirs) {
      const versionPath = path.join(packageDir, versionDir);
      const stat = await fs.stat(versionPath);
      
      if (stat.isDirectory()) {
        const version = VersionParser.extractVersionFromFolder(versionDir, packageName);
        if (version && VersionParser.isValidVersion(version)) {
          versions.push(version);
        }
        
        // Load package info from latest version
        if (!latest || VersionParser.isNewerVersion(latest, version || '')) {
          latest = version || '';
          
          // Try to read package.json for more info
          const packageJsonPath = path.join(versionPath, 'package.json');
          if (await FileManager.exists(packageJsonPath)) {
            try {
              const packageJson = await FileManager.readJSON(packageJsonPath);
              description = packageJson.description || description;
              category = packageJson.category || category;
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
    const sortedVersions = VersionParser.sortVersions(versions);
    
    return {
      name: packageName,
      description,
      category,
      versions: sortedVersions,
      latest: sortedVersions[0] || latest
    };
  } catch (error) {
    console.error(`Error loading package info for ${packageName}:`, error);
    return null;
  }
}
