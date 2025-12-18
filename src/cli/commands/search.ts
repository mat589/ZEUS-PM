import * as path from 'path';
import chalk from 'chalk';
import { FileManager } from '../../utils/file-manager';

export async function searchCommand(query: string): Promise<void> {
  try {
    console.log(chalk.cyan(`\n🔍 Searching for packages: "${query}"\n`));
    
    const results = await searchPackages(query);
    
    if (results.length === 0) {
      console.log(chalk.yellow('No packages found matching your search.'));
      return;
    }

    console.log(chalk.gray(`Found ${results.length} package(s):\n`));
    
    results.forEach((result, index) => {
      const number = chalk.gray(`${index + 1}.`);
      const name = chalk.cyan(result.name);
      const description = chalk.gray(result.description);
      const versions = chalk.yellow(`${result.versions.length} versions`);
      
      console.log(`${number} ${name} ${versions}`);
      console.log(`    ${description}`);
      console.log();
    });
    
  } catch (error) {
    console.error(chalk.red(`❌ Error searching packages: ${error}`));
  }
}

async function searchPackages(query: string): Promise<Array<{name: string, description: string, versions: string[]}>> {
  try {
    const packagesDir = path.join(process.cwd(), 'packages');
    const fs = require('fs-extra');
    
    if (!await FileManager.exists(packagesDir)) {
      return [];
    }

    const packageDirs = await fs.readdir(packagesDir);
    const results: Array<{name: string, description: string, versions: string[]}> = [];
    
    for (const packageDir of packageDirs) {
      const packagePath = path.join(packagesDir, packageDir);
      const stat = await fs.stat(packagePath);
      
      if (stat.isDirectory()) {
        // Check if package name matches query
        if (packageDir.toLowerCase().includes(query.toLowerCase())) {
          const packageInfo = await getPackageInfo(packageDir);
          if (packageInfo) {
            results.push(packageInfo);
          }
        } else {
          // Check description in package.json files
          const packageVersions = await fs.readdir(packagePath);
          for (const versionDir of packageVersions) {
            const versionPath = path.join(packagePath, versionDir);
            const versionStat = await fs.stat(versionPath);
            
            if (versionStat.isDirectory()) {
              const packageJsonPath = path.join(versionPath, 'package.json');
              if (await FileManager.exists(packageJsonPath)) {
                try {
                  const packageJson = await FileManager.readJSON(packageJsonPath);
                  const description = packageJson.description || '';
                  
                  if (description.toLowerCase().includes(query.toLowerCase()) ||
                      packageJson.keywords?.some((keyword: string) => 
                        keyword.toLowerCase().includes(query.toLowerCase()))) {
                    
                    const existing = results.find(r => r.name === packageDir);
                    if (!existing) {
                      const versions = await getPackageVersions(packageDir);
                      results.push({
                        name: packageDir,
                        description,
                        versions
                      });
                    }
                    break; // Only need to check one version
                  }
                } catch (error) {
                  // Skip this version
                }
              }
            }
          }
        }
      }
    }
    
    return results;
  } catch (error) {
    console.error(`Error searching packages:`, error);
    return [];
  }
}

async function getPackageInfo(packageName: string): Promise<{name: string, description: string, versions: string[]} | null> {
  try {
    const versions = await getPackageVersions(packageName);
    if (versions.length === 0) {
      return null;
    }

    // Get description from latest version
    const latestVersionDir = versions[0].replace('v', '');
    const packageJsonPath = path.join(process.cwd(), 'packages', packageName, `${packageName}-${latestVersionDir}`, 'package.json');
    
    let description = 'Package';
    
    if (await FileManager.exists(packageJsonPath)) {
      try {
        const packageJson = await FileManager.readJSON(packageJsonPath);
        description = packageJson.description || description;
      } catch (error) {
        // Use default description
      }
    }

    return {
      name: packageName,
      description,
      versions
    };
  } catch (error) {
    return null;
  }
}

async function getPackageVersions(packageName: string): Promise<string[]> {
  try {
    const packageDir = path.join(process.cwd(), 'packages', packageName);
    const fs = require('fs-extra');
    const dirs = await fs.readdir(packageDir);
    
    const versions: string[] = [];
    
    for (const dir of dirs) {
      const dirPath = path.join(packageDir, dir);
      const stat = await fs.stat(dirPath);
      
      if (stat.isDirectory()) {
        // Extract version number
        const match = dir.match(new RegExp(`${packageName}-v(.+)`, 'i'));
        if (match && match[1]) {
          versions.push(match[1]);
        }
      }
    }
    
    // Sort versions (latest first)
    return versions.sort((a, b) => {
      const semver = require('semver');
      return semver.compare(b, a);
    });
  } catch (error) {
    return [];
  }
}
