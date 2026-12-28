// Starts Vitest from the folder's real name. On Windows a terminal can be in "c:\..." instead of
// "C:\...". Vitest then loads itself twice, and every test file fails with "reading 'config'".
import { spawnSync } from 'node:child_process';
import { realpathSync } from 'node:fs';

const cwd = realpathSync.native('.').replace(/^[a-z]:/, (drive) => drive.toUpperCase());
const { status } = spawnSync(process.execPath, ['node_modules/vitest/vitest.mjs', 'run', ...process.argv.slice(2)], { cwd, stdio: 'inherit' });
process.exit(status ?? 1);
