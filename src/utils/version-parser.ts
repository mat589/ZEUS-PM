import * as semver from 'semver';

export interface VersionInfo {
  name: string;
  version: string;
  fullName: string;
  isLatest: boolean;
  sortOrder: number;
}

export class VersionParser {
  static extractVersionFromFolder(folderName: string, packageName: string): string | null {
    // Match patterns like "git-v2.42.0", "react-v18.2.0", etc.
    // Also "vim-0.8.0" (without v)
    
    // First try with explicit -v
    // Escape packageName not strictly necessary for simple names but good practice if names have special chars
    // But assuming simple names for now.
    
    // Case 1: packageName-v1.0.0
    let pattern = new RegExp(`^${packageName}-v(.+)$`, 'i');
    let match = folderName.match(pattern);
    
    if (match && match[1]) {
      return match[1];
    }
    
    // Case 2: packageName-1.0.0
    pattern = new RegExp(`^${packageName}-(.+)$`, 'i');
    match = folderName.match(pattern);
    
    if (match && match[1]) {
      // Check if the captured part looks like a version to avoid matching "project-docs" as version "docs"
      // Although isValidVersion later checks this, we want to be reasonably sure.
      return match[1];
    }
    
    return null;
  }

  static parseVersionString(version: string): semver.SemVer | null {
    try {
      return semver.parse(version) || semver.coerce(version);
    } catch (error) {
      return null;
    }
  }

  static compareVersions(v1: string, v2: string): number {
    const sv1 = this.parseVersionString(v1);
    const sv2 = this.parseVersionString(v2);
    if (!sv1 || !sv2) {
        // Fallback to string comparison if not valid semver
        return v1.localeCompare(v2);
    }
    return semver.compare(sv1, sv2);
  }

  static sortVersions(versions: string[], ascending: boolean = false): string[] {
    const sorted = versions.sort((a, b) => this.compareVersions(a, b));
    return ascending ? sorted : sorted.reverse();
  }

  static isValidVersion(version: string): boolean {
    return this.parseVersionString(version) !== null;
  }

  static isNewerVersion(current: string, candidate: string): boolean {
    const currentVer = this.parseVersionString(current);
    const candidateVer = this.parseVersionString(candidate);
    if (!currentVer || !candidateVer) return false;
    return semver.gt(candidateVer, currentVer);
  }

  static isOlderVersion(current: string, candidate: string): boolean {
    const currentVer = this.parseVersionString(current);
    const candidateVer = this.parseVersionString(candidate);
    if (!currentVer || !candidateVer) return false;
    return semver.lt(candidateVer, currentVer);
  }

  static formatVersionInfo(folderName: string, packageName: string): VersionInfo | null {
    const version = this.extractVersionFromFolder(folderName, packageName);
    
    if (!version || !this.isValidVersion(version)) {
      return null;
    }

    const semverVersion = this.parseVersionString(version);
    if (!semverVersion) {
      return null;
    }

    return {
      name: packageName,
      version,
      fullName: `${packageName}-v${version}`,
      isLatest: false, // Will be set by caller
      sortOrder: semverVersion.major * 10000 + semverVersion.minor * 100 + semverVersion.patch
    };
  }

  static getLatestVersion(versions: string[]): string | null {
    if (versions.length === 0) {
      return null;
    }

    return versions.reduce((latest, current) => {
      return this.isNewerVersion(latest, current) ? current : latest;
    });
  }

  static getNextVersion(current: string, versions: string[]): string | null {
    const sorted = this.sortVersions(versions, true); // ascending
    const currentIndex = sorted.indexOf(current);
    
    if (currentIndex === -1 || currentIndex === sorted.length - 1) {
      return null; // Current version not found or already latest
    }

    return sorted[currentIndex + 1];
  }

  static getPreviousVersion(current: string, versions: string[]): string | null {
    const sorted = this.sortVersions(versions, true); // ascending
    const currentIndex = sorted.indexOf(current);
    
    if (currentIndex <= 0) {
      return null; // Current version not found or already earliest
    }

    return sorted[currentIndex - 1];
  }
}
