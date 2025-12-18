import chalk from 'chalk';

export async function outdatedCommand(): Promise<void> {
  console.log(chalk.yellow('⚠️  Command "outdated" is not yet implemented.'));
  console.log(chalk.gray('This will be available in a future version.'));
}
