import chalk from 'chalk';
import { MountManager, MountRecord } from '../../utils/mount-manager';

export async function listCommand(): Promise<void> {
  console.log(chalk.cyan('\n🔌 ZeusVolume - Active Mounts\n'));
  
  const mounts = MountManager.getAllMounts();
  
  if (Object.keys(mounts).length === 0) {
    console.log(chalk.yellow('📭 No active mounts'));
    console.log(chalk.gray('\nMount a repository with: zeusvolume mount <repo> <path>\n'));
    return;
  }
  
  console.log(chalk.gray('Active mounts:\n'));
  
  let index = 1;
  for (const [id, record] of Object.entries(mounts)) {
    const r = record as MountRecord;
    const status = MountManager.isMounted(id) 
      ? chalk.green('● Active') 
      : chalk.red('● Inactive');
    
    console.log(`${index}. ${chalk.cyan(r.repo)}`);
    console.log(`   Mount point: ${chalk.white(r.mountPath)}`);
    console.log(`   Status: ${status}`);
    console.log(`   Branch: ${chalk.gray(r.branch || 'main')}`);
    console.log(`   Since: ${chalk.gray(new Date(r.createdAt).toLocaleString())}`);
    console.log();
    index++;
  }
  
  console.log(chalk.gray('Total mounts: ') + chalk.cyan(Object.keys(mounts).length));
  console.log(chalk.gray('\nUnmount with: zeusvolume unmount <path>\n'));
}
