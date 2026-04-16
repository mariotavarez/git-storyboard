import { execSync } from 'node:child_process';
export function isGitRepo(dir = process.cwd()) {
    try {
        execSync('git rev-parse --git-dir', { cwd: dir, stdio: 'pipe' });
        return true;
    }
    catch {
        return false;
    }
}
export function getGitRoot(dir = process.cwd()) {
    try {
        return execSync('git rev-parse --show-toplevel', { cwd: dir, stdio: 'pipe' })
            .toString()
            .trim();
    }
    catch {
        throw new Error('Not inside a Git repository.');
    }
}
export function runGitLog(options) {
    const { limit, branch, cwd } = options;
    const ref = branch ? branch : '--all';
    const cmd = `git log ${ref} --format="%H|%h|%P|%s|%an|%ar|%D" -n ${limit}`;
    try {
        return execSync(cmd, { cwd, stdio: 'pipe', maxBuffer: 10 * 1024 * 1024 })
            .toString()
            .trim();
    }
    catch (err) {
        throw new Error(`Failed to run git log: ${err.message}`);
    }
}
export function runGitLogGraph(options) {
    const { limit, branch, cwd } = options;
    const ref = branch ? branch : '--all';
    const cmd = `git log ${ref} --oneline --decorate --graph -n ${limit}`;
    try {
        return execSync(cmd, { cwd, stdio: 'pipe', maxBuffer: 10 * 1024 * 1024 })
            .toString()
            .trim();
    }
    catch {
        return '';
    }
}
export function getRepoName(cwd) {
    try {
        const remote = execSync('git remote get-url origin', { cwd, stdio: 'pipe' })
            .toString()
            .trim();
        const match = remote.match(/\/([^/]+?)(?:\.git)?$/);
        return match ? match[1] : 'repository';
    }
    catch {
        return cwd.split('/').pop() || 'repository';
    }
}
//# sourceMappingURL=git.js.map