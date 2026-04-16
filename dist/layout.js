const BRANCH_COLORS = {
    main: '#58a6ff',
    master: '#58a6ff',
    develop: '#d2a8ff',
    dev: '#d2a8ff',
};
const PALETTE = [
    '#58a6ff', // blue (main)
    '#3fb950', // green (feat)
    '#f85149', // red (fix)
    '#d2a8ff', // purple
    '#ffa657', // orange
    '#79c0ff', // light blue
    '#56d364', // light green
    '#ff7b72', // light red
    '#e3b341', // yellow
    '#bc8cff', // lavender
];
function getBranchColor(name, index) {
    if (BRANCH_COLORS[name])
        return BRANCH_COLORS[name];
    if (/^feat(ure)?[/\-_]/.test(name))
        return '#3fb950';
    if (/^fix[/\-_]/.test(name) || /^hotfix[/\-_]/.test(name) || /^bugfix[/\-_]/.test(name))
        return '#f85149';
    if (/^release[/\-_]/.test(name))
        return '#ffa657';
    if (/^chore[/\-_]/.test(name))
        return '#8b949e';
    if (/^docs?[/\-_]/.test(name))
        return '#e3b341';
    return PALETTE[index % PALETTE.length];
}
export function buildLayout(graph) {
    const { commits } = graph;
    if (commits.length === 0) {
        return { nodes: [], edges: [], lanes: [] };
    }
    // Assign lanes based on branches
    const laneMap = new Map();
    const laneOrder = [];
    // First pass: identify all named branches in order of first appearance
    for (const commit of commits) {
        for (const branch of commit.branches) {
            if (!laneMap.has(branch)) {
                const idx = laneOrder.length;
                laneOrder.push(branch);
                laneMap.set(branch, {
                    name: branch,
                    color: getBranchColor(branch, idx),
                    commits: [],
                    index: idx,
                });
            }
        }
    }
    // Ensure there's at least a default lane
    if (laneOrder.length === 0) {
        laneOrder.push('commits');
        laneMap.set('commits', {
            name: 'commits',
            color: PALETTE[0],
            commits: [],
            index: 0,
        });
    }
    // Assign each commit to a lane
    const commitLaneMap = new Map();
    for (const commit of commits) {
        let laneName;
        if (commit.branches.length > 0) {
            laneName = commit.branches[0];
        }
        else {
            laneName = laneOrder[0];
        }
        commitLaneMap.set(commit.hash, laneName);
        laneMap.get(laneName)?.commits.push(commit.hash);
    }
    // Build nodes (commits are newest-first; we reverse for display left-to-right)
    const reversedCommits = [...commits].reverse();
    const nodes = reversedCommits.map((commit, i) => {
        const laneName = commitLaneMap.get(commit.hash) || laneOrder[0];
        const lane = laneMap.get(laneName);
        return {
            commit,
            lane: lane.index,
            laneColor: lane.color,
            x: i,
            y: lane.index,
        };
    });
    // Build edges
    const hashToNodeIndex = new Map();
    for (let i = 0; i < nodes.length; i++) {
        hashToNodeIndex.set(nodes[i].commit.hash, i);
    }
    const edges = [];
    for (const node of nodes) {
        for (const parentHash of node.commit.parents) {
            const parentNode = nodes.find((n) => n.commit.hash === parentHash);
            if (parentNode) {
                edges.push({
                    from: node.commit.hash,
                    to: parentHash,
                    fromLane: node.lane,
                    toLane: parentNode.lane,
                });
            }
        }
    }
    return {
        nodes,
        edges,
        lanes: laneOrder.map((name) => laneMap.get(name)),
    };
}
//# sourceMappingURL=layout.js.map