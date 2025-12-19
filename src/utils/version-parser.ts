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
    const sv1 = this.parseVersionForComparison(v1);
    const sv2 = this.parseVersionForComparison(v2);
    return semver.compare(sv1, sv2);
  }

  static sortVersions(versions: string[], ascending: boolean = false): string[] {
    const sorted = versions.sort((a, b) => this.compareVersions(a, b));
    return ascending ? sorted : sorted.reverse();
  }

  static isValidVersion(version: string): boolean {
    // Accept semantic versions
    if (semver.valid(version) !== null) {
      return true;
    }
    // Accept simple version strings like "v1", "v2", "v1.0", or plain numbers "1", "2", etc.
    return /^v\d+(\.\d+)*$/.test(version) || /^\d+$/.test(version);
  }

  static isNewerVersion(current: string, candidate: string): boolean {
    const sc = this.parseVersionForComparison(current);
    const cc = this.parseVersionForComparison(candidate);
    return semver.gt(cc, sc);
  }

  static isOlderVersion(current: string, candidate: string): boolean {
    const sc = this.parseVersionForComparison(current);
    const cc = this.parseVersionForComparison(candidate);
    return semver.lt(cc, sc);
  }

  private static parseVersionForComparison(version: string): string {
    // Convert version strings to semantic versions for comparison
    if (version.startsWith('v')) {
      // Remove 'v' prefix and convert dots to semantic version format
      const parts = version.substring(1).split('.');
      while (parts.length < 3) {
        parts.push('0');
      }
      return parts.join('.');
    } else if (/^\d+$/.test(version)) {
      // Handle plain numbers like "1", "2", "3"
      return `${version}.0.0`;
    }
    return version;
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
