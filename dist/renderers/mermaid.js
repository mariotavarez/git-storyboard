export function renderMermaid(graph, layout) {
    const lines = ['gitGraph'];
    if (layout.lanes.length === 0) {
        return lines.join('\n');
    }
    // Group commits by lane, preserving original order (newest first → reversed)
    const reversedCommits = [...graph.commits].reverse();
    // Track current branch in mermaid output
    let currentBranch = '';
    const createdBranches = new Set();
    // Mermaid gitGraph doesn't support multiple parents well — we do a best-effort
    // Walk commits in chronological order
    for (const commit of reversedCommits) {
        const branch = commit.branches[0] || layout.lanes[0]?.name || 'main';
        const safeBranch = branch.replace(/[^a-zA-Z0-9_\-/]/g, '-');
        if (currentBranch !== safeBranch) {
            if (!createdBranches.has(safeBranch)) {
                lines.push(`  branch ${safeBranch}`);
                createdBranches.add(safeBranch);
            }
            lines.push(`  checkout ${safeBranch}`);
            currentBranch = safeBranch;
        }
        // Sanitize subject for mermaid
        const safeSubject = commit.subject
            .replace(/"/g, "'")
            .replace(/[`]/g, "'")
            .slice(0, 72);
        if (commit.tags.length > 0) {
            lines.push(`  commit id: "${commit.shortHash}: ${safeSubject}" tag: "${commit.tags[0]}"`);
        }
        else if (commit.isMerge) {
            lines.push(`  merge ${currentBranch} id: "${commit.shortHash}: ${safeSubject}"`);
        }
        else {
            lines.push(`  commit id: "${commit.shortHash}: ${safeSubject}"`);
        }
    }
    const output = ['```mermaid', ...lines, '```'].join('\n');
    return output;
}
//# sourceMappingURL=mermaid.js.map