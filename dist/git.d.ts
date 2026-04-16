export declare function isGitRepo(dir?: string): boolean;
export declare function getGitRoot(dir?: string): string;
export declare function runGitLog(options: {
    limit: number;
    branch?: string;
    cwd: string;
}): string;
export declare function runGitLogGraph(options: {
    limit: number;
    branch?: string;
    cwd: string;
}): string;
export declare function getRepoName(cwd: string): string;
//# sourceMappingURL=git.d.ts.map