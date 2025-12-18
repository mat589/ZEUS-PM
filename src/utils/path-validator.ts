import * as path from 'path';

export interface ValidationResult {
  isValid: boolean;
  errors: string[];
  normalizedPath?: string;
}

export class PathValidator {
  static validatePath(inputPath: string): ValidationResult {
    const errors: string[] = [];
    let normalizedPath: string;

    try {
      // Normalize the path
      normalizedPath = path.normalize(inputPath);
      
      // Check if path is empty
      if (!inputPath || inputPath.trim() === '') {
        errors.push('Path cannot be empty');
      }

      // Check for invalid characters (basic check)
      const invalidChars = /[<>:"/\\|?*]/;
      if (invalidChars.test(inputPath)) {
        errors.push('Path contains invalid characters');
      }

      // Check for reserved names on Windows
      const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
      const pathParts = normalizedPath.split(path.sep);
      const lastPart = pathParts[pathParts.length - 1];
      
      if (lastPart && reservedNames.includes(lastPart.toUpperCase())) {
        errors.push(`Path cannot use reserved name: ${lastPart}`);
      }

      // Check path length (basic check)
      if (normalizedPath.length > 260) {
        errors.push('Path is too long (exceeds 260 characters)');
      }

    } catch (error) {
      errors.push(`Invalid path format: ${error instanceof Error ? error.message : 'Unknown error'}`);
      normalizedPath = '';
    }

    return {
      isValid: errors.length === 0,
      errors,
      normalizedPath: errors.length === 0 ? normalizedPath : undefined
    };
  }

  static validateInstallationPath(basePath: string, packageName: string): ValidationResult {
    const fullPath = path.join(basePath, packageName);
    return this.validatePath(fullPath);
  }

  static isWritableDirectory(dirPath: string): boolean {
    try {
      // This is a basic check - in a real implementation you'd want more robust checks
      return dirPath.length > 0 && !dirPath.includes('..');
    } catch (error) {
      return false;
    }
  }

  static createDirectoryIfNotExists(dirPath: string): { success: boolean; error?: string } {
    try {
      const fs = require('fs');
      const path = require('path');
      
      if (!fs.existsSync(dirPath)) {
        fs.mkdirSync(dirPath, { recursive: true });
      }
      
      return { success: true };
    } catch (error) {
      return { success: false, error: error instanceof Error ? error.message : 'Unknown error' };
    }
  }
}
