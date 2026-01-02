#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import { mountCommand } from './commands/mount';
import { unmountCommand } from './commands/unmount';
import { listCommand } from './commands/list';

const program = new Command();

program
  .name('zeusvolume')
  .description('Mount GitHub repositories as virtual FUSE filesystems with instant bidirectional sync')
  .version('1.0.0');

program
  .command('mount')
  .description('Mount a GitHub repository as a virtual drive')
  .argument('<github-repo>', 'GitHub repository (format: owner/repo or full URL)')
  .argument('<mount-path>', 'Local mount path for the filesystem')
  .option('-t, --token <token>', 'GitHub personal access token')
  .option('-k, --key <key-path>', 'Path to private key file')
  .option('-m, --message <message>', 'Default commit message for changes')
  .option('-p, --port <port>', 'Port for SSH proxy (default: 22)')
  .action(mountCommand);

program
  .command('unmount')
  .description('Unmount a mounted repository')
  .argument('<mount-path>', 'Mount point to unmount')
  .action(unmountCommand);

program
  .command('list')
  .description('List all active mounts')
  .action(listCommand);

// Handle command not found
program.on('command:*', (cmd) => {
  console.error(chalk.red(`\n❌ Unknown command: ${cmd[0]}`));
  console.log(chalk.yellow('\nAvailable commands:'));
  program.commands.forEach((command) => {
    console.log(`  ${chalk.cyan(command.name())} - ${command.description()}`);
  });
  process.exit(1);
});

// Main entry point
if (require.main === module) {
  program.parse(process.argv);
}

export { program };
