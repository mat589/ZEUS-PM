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
    const pattern = new RegExp(`${packageName}-v(.+)`, 'i');
    const match = folderName.match(pattern);
    
    if (match && match[1]) {
      return match[1];
    }
    
    return null;
  }

  static parseVersionString(version: string): semver.SemVer | null {
    try {
      return semver.parse(version);
    } catch (error) {
      return null;
    }
  }

  static compareVersions(v1: string, v2: string): number {
    return semver.compare(v1, v2);
  }

  static sortVersions(versions: string[], ascending: boolean = false): string[] {
    const sorted = versions.sort((a, b) => semver.compare(a, b));
    return ascending ? sorted : sorted.reverse();
  }

  static isValidVersion(version: string): boolean {
    // Accept semantic versions
    if (semver.valid(version) !== null) {
      return true;
    }
    // Accept simple version strings like "v1", "v2", etc.
    return /^v\d+(\.\d+)*(\.\d+)?$/.test(version);
  }

  static isNewerVersion(current: string, candidate: string): boolean {
    return semver.gt(candidate, current);
  }

  static isOlderVersion(current: string, candidate: string): boolean {
    return semver.lt(candidate, current);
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
      return semver.gt(current, latest) ? current : latest;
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
