export interface Commit {
    hash: string;
    shortHash: string;
    parents: string[];
    subject: string;
    author: string;
    relativeDate: string;
    refs: string[];
    branches: string[];
    tags: string[];
    isMerge: boolean;
}
export interface CommitGraph {
    commits: Commit[];
    commitMap: Map<string, Commit>;
    branches: string[];
    tags: string[];
}
export interface Lane {
    name: string;
    color: string;
    commits: string[];
    index: number;
}
export interface LayoutNode {
    commit: Commit;
    lane: number;
    laneColor: string;
    x: number;
    y: number;
}
export interface LayoutGraph {
    nodes: LayoutNode[];
    edges: Array<{
        from: string;
        to: string;
        fromLane: number;
        toLane: number;
    }>;
    lanes: Lane[];
}
export type OutputFormat = 'html' | 'mermaid' | 'json';
export interface CliOptions {
    format: OutputFormat;
    output: string;
    limit: number;
    branch?: string;
    open: boolean;
}
//# sourceMappingURL=types.d.ts.map