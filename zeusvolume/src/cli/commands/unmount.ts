import * as path from 'path';
import chalk from 'chalk';
import { MountManager, MountRecord } from '../../utils/mount-manager';

export async function unmountCommand(mountPath: string): Promise<void> {
  console.log(chalk.cyan('\n🔌 ZeusVolume - Unmount Repository\n'));
  
  try {
    const mounts = MountManager.getAllMounts();
    let foundMount: { id: string; mountPath: string; repo: string } | null = null;
    
    for (const [id, record] of Object.entries(mounts)) {
      const r = record as MountRecord;
      if (r.mountPath === mountPath) {
        foundMount = { id, mountPath: r.mountPath, repo: r.repo };
        break;
      }
    }
    
    if (!foundMount) {
      console.error(chalk.red(`❌ No mount found at '${mountPath}'`));
      console.log(chalk.yellow('\nActive mounts:'));
      const allMounts = MountManager.getAllMounts();
      
      if (Object.keys(allMounts).length === 0) {
        console.log(chalk.gray('  No active mounts'));
      } else {
        for (const [, record] of Object.entries(allMounts)) {
          const r = record as MountRecord;
          console.log(`  - ${chalk.cyan(r.mountPath)} -> ${r.repo}`);
        }
      }
      return;
    }
    
    console.log(`📂 Unmounting: ${chalk.cyan(foundMount.repo)}`);
    console.log(`📍 From: ${chalk.cyan(foundMount.mountPath)}\n`);
    
    const fsInstance = MountManager.getMount(foundMount.id);
    
    if (!fsInstance) {
      console.error(chalk.red('❌ Mount instance not found'));
      MountManager.removeMount(foundMount.id);
      return;
    }
    
    await fsInstance.unmount();
    
    MountManager.removeMount(foundMount.id);
    
    console.log(chalk.green('✅ Repository unmounted successfully'));
    console.log(chalk.gray(`\n🗑️  Mount record removed for: ${foundMount.mountPath}\n`));
    
  } catch (error) {
    console.error(chalk.red(`\n❌ Unmount failed: ${error}`));
  }
}
