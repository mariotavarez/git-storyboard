import { execSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export function isGitRepo(dir: string = process.cwd()): boolean {
  try {
    execSync('git rev-parse --git-dir', { cwd: dir, stdio: 'pipe' });
    return true;
  } catch {
    return false;
  }
}

export function getGitRoot(dir: string = process.cwd()): string {
  try {
    return execSync('git rev-parse --show-toplevel', { cwd: dir, stdio: 'pipe' })
      .toString()
      .trim();
  } catch {
    throw new Error('Not inside a Git repository.');
  }
}

export function runGitLog(options: {
  limit: number;
  branch?: string;
  cwd: string;
}): string {
  const { limit, branch, cwd } = options;
  const ref = branch ? branch : '--all';
  const cmd = `git log ${ref} --format="%H|%h|%P|%s|%an|%ar|%D" -n ${limit}`;
  try {
    return execSync(cmd, { cwd, stdio: 'pipe', maxBuffer: 10 * 1024 * 1024 })
      .toString()
      .trim();
  } catch (err: any) {
    throw new Error(`Failed to run git log: ${err.message}`);
  }
}

export function runGitLogGraph(options: {
  limit: number;
  branch?: string;
  cwd: string;
}): string {
  const { limit, branch, cwd } = options;
  const ref = branch ? branch : '--all';
  const cmd = `git log ${ref} --oneline --decorate --graph -n ${limit}`;
  try {
    return execSync(cmd, { cwd, stdio: 'pipe', maxBuffer: 10 * 1024 * 1024 })
      .toString()
      .trim();
  } catch {
    return '';
  }
}

export function getRepoName(cwd: string): string {
  try {
    const remote = execSync('git remote get-url origin', { cwd, stdio: 'pipe' })
      .toString()
      .trim();
    const match = remote.match(/\/([^/]+?)(?:\.git)?$/);
    return match ? match[1] : 'repository';
  } catch {
    return cwd.split('/').pop() || 'repository';
  }
}
