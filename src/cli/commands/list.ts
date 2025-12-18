import * as path from 'path';
import chalk from 'chalk';
import { VersionParser } from '../../utils/version-parser';
import { GitHub, GitHubContent } from '../../utils/github';

interface PackageInfo {
  name: string;
  description: string;
  category: string;
  versions: string[];
  latest: string;
}

export async function listCommand(packageName?: string): Promise<void> {
  try {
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
  console.log(chalk.cyan('🔄 Fetching packages from GitHub...'));
  
  try {
    // Use recursive tree fetch to avoid N+1 requests
    const tree = await GitHub.fetchTreeRecursive();
    
    // Map to store package info: name -> versions[]
    const packageVersions = new Map<string, Set<string>>();
    
    // Parse tree
    for (const item of tree.tree) {
        if (!item.path.startsWith('packages/')) continue;
        
        const parts = item.path.split('/');
        // We expect: packages/packageName/versionFolder
        // If it's a directory (tree) and depth is 3 (packages, pkg, ver)
        if (parts.length === 3 && item.type === 'tree') {
            const pkgName = parts[1];
            const verFolder = parts[2];
            
            const version = VersionParser.extractVersionFromFolder(verFolder, pkgName);
            if (version && VersionParser.isValidVersion(version)) {
                if (!packageVersions.has(pkgName)) {
                    packageVersions.set(pkgName, new Set());
                }
                packageVersions.get(pkgName)!.add(version);
            }
        }
    }
    
    const packageInfos: PackageInfo[] = [];
    
    for (const [name, versionsSet] of packageVersions.entries()) {
        const versions = Array.from(versionsSet);
        if (versions.length === 0) continue;
        
        const sortedVersions = VersionParser.sortVersions(versions);
        const latest = sortedVersions[0];
        
        packageInfos.push({
            name,
            description: 'Package', // Cannot fetch description efficiently without more requests
            category: 'general',
            versions: sortedVersions,
            latest
        });
    }

    // Sort packages alphabetically
    packageInfos.sort((a, b) => a.name.localeCompare(b.name));

    console.log(chalk.cyan(`\n📦 Available Packages (${packageInfos.length} libraries):\n`));
    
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

  } catch (error) {
      console.error(chalk.red("Failed to fetch packages from GitHub."));
      console.error(error);
      throw error;
  }
}

async function listPackageVersions(packageName: string): Promise<void> {
  console.log(chalk.cyan(`🔄 Fetching versions for ${packageName}...`));
  
  const packageInfo = await getPackageInfo(packageName);
  
  if (!packageInfo) {
    console.log(chalk.red(`❌ Package '${packageName}' not found.`));
    console.log(chalk.yellow('\nAvailable packages:'));
    await listAllPackages();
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
    // Use fetchTreeRecursive to save API calls
    const tree = await GitHub.fetchTreeRecursive();
    
    const versions: string[] = [];
    let description = 'Package';
    let category = 'general';
    let latest = '';
    
    // Filter tree for this package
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

    if (versions.length === 0) {
      return null;
    }

    // Sort versions (latest first)
    const sortedVersions = VersionParser.sortVersions(versions);
    latest = sortedVersions[0];
    
    return {
      name: packageName,
      description,
      category,
      versions: sortedVersions,
      latest
    };
  } catch (error) {
    // If 404, it means package doesn't exist
    return null;
  }
}
