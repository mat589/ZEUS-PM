import * as fs from 'fs-extra';
import * as path from 'path';

export class FileManager {
  static async readJSON(filePath: string): Promise<any> {
    try {
      const content = await fs.readFile(filePath, 'utf8');
      return JSON.parse(content);
    } catch (error) {
      throw new Error(`Failed to read JSON file ${filePath}: ${error}`);
    }
  }

  static async writeJSON(filePath: string, data: any): Promise<void> {
    try {
      await fs.ensureDir(path.dirname(filePath));
      await fs.writeFile(filePath, JSON.stringify(data, null, 2));
    } catch (error) {
      throw new Error(`Failed to write JSON file ${filePath}: ${error}`);
    }
  }

  static async ensureDir(dirPath: string): Promise<void> {
    try {
      await fs.ensureDir(dirPath);
    } catch (error) {
      throw new Error(`Failed to ensure directory ${dirPath}: ${error}`);
    }
  }

  static async copyDir(src: string, dest: string): Promise<void> {
    try {
      await fs.ensureDir(dest);
      await fs.copy(src, dest);
    } catch (error) {
      throw new Error(`Failed to copy directory from ${src} to ${dest}: ${error}`);
    }
  }

  static async removeDir(dirPath: string): Promise<void> {
    try {
      await fs.remove(dirPath);
    } catch (error) {
      throw new Error(`Failed to remove directory ${dirPath}: ${error}`);
    }
  }

  static async exists(filePath: string): Promise<boolean> {
    return fs.pathExists(filePath);
  }

  static getCurrentDirectory(): string {
    return process.cwd();
  }

  static joinPath(...paths: string[]): string {
    return path.join(...paths);
  }

  static normalizePath(filePath: string): string {
    return path.normalize(filePath);
  }

  static resolvePath(filePath: string): string {
    return path.resolve(filePath);
  }
}
