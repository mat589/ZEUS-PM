import chalk from 'chalk';

export async function infoCommand(): Promise<void> {
  console.log(chalk.yellow('⚠️  Command "info" is not yet implemented.'));
  console.log(chalk.gray('This will be available in a future version.'));
}
