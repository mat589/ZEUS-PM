type LogLevel = 'debug' | 'info' | 'warn' | 'error';

export class Logger {
  private prefix: string;
  private level: LogLevel;
  
  constructor(prefix: string = 'app', level: LogLevel = 'info') {
    this.prefix = prefix;
    this.level = level;
  }
  
  debug(message: string, ...args: any[]): void {
    this.log('debug', message, ...args);
  }
  
  info(message: string, ...args: any[]): void {
    this.log('info', message, ...args);
  }
  
  warn(message: string, ...args: any[]): void {
    this.log('warn', message, ...args);
  }
  
  error(message: string, ...args: any[]): void {
    this.log('error', message, ...args);
  }
  
  private log(level: LogLevel, message: string, ...args: any[]): void {
    if (!this.shouldLog(level)) return;
    
    const timestamp = new Date().toISOString();
    const levelPrefix = this.getLevelPrefix(level);
    const formattedMessage = `[${timestamp}] [${this.prefix}] ${levelPrefix} ${message}`;
    
    switch (level) {
      case 'error':
        console.error(formattedMessage, ...args);
        break;
      case 'warn':
        console.warn(formattedMessage, ...args);
        break;
      case 'debug':
        if (process.env.DEBUG) {
          console.log(formattedMessage, ...args);
        }
        break;
      default:
        console.log(formattedMessage, ...args);
    }
  }
  
  private shouldLog(level: LogLevel): boolean {
    const levels: LogLevel[] = ['debug', 'info', 'warn', 'error'];
    return levels.indexOf(level) >= levels.indexOf(this.level);
  }
  
  private getLevelPrefix(level: LogLevel): string {
    const prefixes: Record<LogLevel, string> = {
      debug: '🔍 DEBUG',
      info: 'ℹ️  INFO',
      warn: '⚠️  WARN',
      error: '❌ ERROR'
    };
    return prefixes[level];
  }
  
  setLevel(level: LogLevel): void {
    this.level = level;
  }
  
  createChild(prefix: string): Logger {
    return new Logger(`${this.prefix}:${prefix}`, this.level);
  }
}
