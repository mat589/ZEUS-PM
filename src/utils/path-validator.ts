import * as path from 'path';
import * as fs from 'fs-extra';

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
      // Trim whitespace from input
      const trimmedPath = inputPath.trim();
      
      // Check if path is empty
      if (!trimmedPath) {
        errors.push('Path cannot be empty');
        return { isValid: false, errors };
      }

      // Normalize the path (handles both Windows and Unix paths)
      normalizedPath = path.normalize(trimmedPath);
      
      // Check for truly invalid characters in path components
      // Note: We need to check each path component individually
      // Path separators (: for Windows drive, / and \ for directories) are valid
      const pathParts = normalizedPath.split(path.sep);
      
      // For Windows, check if it starts with a drive letter (e.g., C:\)
      const isWindowsPath = /^[a-zA-Z]:/.test(normalizedPath);
      
      // Check each path component for invalid characters
      // Invalid chars for file/folder names: < > " | ? *
      // Note: : is only valid as part of drive letter (C:), not in file names
      for (let i = 0; i < pathParts.length; i++) {
        const part = pathParts[i];
        
        // Skip empty parts and drive letters
        if (!part || (i === 0 && isWindowsPath && /^[a-zA-Z]:$/.test(part))) {
          continue;
        }
        
        // Check for invalid characters in this path component
        const invalidChars = /[<>"|?*]/;
        // Colon is invalid except in drive letter (already handled above)
        if (invalidChars.test(part) || (part.includes(':') && !(i === 0 && isWindowsPath))) {
          errors.push(`Path component "${part}" contains invalid characters`);
        }
      }

      // Check for reserved names on Windows
      const reservedNames = ['CON', 'PRN', 'AUX', 'NUL', 'COM1', 'COM2', 'COM3', 'COM4', 'COM5', 'COM6', 'COM7', 'COM8', 'COM9', 'LPT1', 'LPT2', 'LPT3', 'LPT4', 'LPT5', 'LPT6', 'LPT7', 'LPT8', 'LPT9'];
      
      for (const part of pathParts) {
        if (part) {
          // Remove extension if present
          const nameWithoutExt = part.split('.')[0];
          if (reservedNames.includes(nameWithoutExt.toUpperCase())) {
            errors.push(`Path cannot use reserved name: ${part}`);
          }
        }
      }

      // Check path length (Windows MAX_PATH is 260, but we'll be lenient)
      if (normalizedPath.length > 500) {
        errors.push('Path is too long (exceeds 500 characters)');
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

  static async validateInstallationPath(basePath: string, packageName?: string): Promise<ValidationResult> {
    // Validate the base path itself (don't append packageName for validation)
    const validation = this.validatePath(basePath);
    
    if (!validation.isValid) {
      return validation;
    }

    // Create the directory if it doesn't exist
    try {
      await fs.ensureDir(validation.normalizedPath!);
    } catch (error) {
      return {
        isValid: false,
        errors: [`Failed to create directory: ${error instanceof Error ? error.message : 'Unknown error'}`]
      };
    }

    return validation;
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
