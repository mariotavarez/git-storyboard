import type { Commit, CommitGraph } from './types.js';

function parseRefs(refsStr: string): { branches: string[]; tags: string[] } {
  if (!refsStr.trim()) return { branches: [], tags: [] };

  const branches: string[] = [];
  const tags: string[] = [];

  const parts = refsStr.split(',').map((s) => s.trim());
  for (const part of parts) {
    if (!part) continue;
    if (part.startsWith('tag: ')) {
      tags.push(part.replace('tag: ', '').trim());
    } else if (part === 'HEAD') {
      // skip bare HEAD
    } else if (part.startsWith('HEAD -> ')) {
      branches.push(part.replace('HEAD -> ', '').trim());
    } else if (part.startsWith('origin/')) {
      // remote branch — include without prefix
      const name = part.replace('origin/', '');
      if (!branches.includes(name)) branches.push(name);
    } else {
      branches.push(part.trim());
    }
  }

  return { branches, tags };
}

export function parseGitLog(raw: string): CommitGraph {
  const commits: Commit[] = [];
  const commitMap = new Map<string, Commit>();
  const allBranches = new Set<string>();
  const allTags = new Set<string>();

  const lines = raw.split('\n').filter(Boolean);

  for (const line of lines) {
    // Format: "%H|%h|%P|%s|%an|%ar|%D"
    const pipeIdx = line.indexOf('|');
    if (pipeIdx === -1) continue;

    const parts = line.split('|');
    if (parts.length < 7) continue;

    const [hash, shortHash, parentsStr, subject, author, relativeDate, ...refParts] = parts;
    const refsStr = refParts.join('|');

    if (!hash || hash.length < 7) continue;

    const parents = parentsStr ? parentsStr.trim().split(/\s+/).filter(Boolean) : [];
    const { branches, tags } = parseRefs(refsStr);

    branches.forEach((b) => allBranches.add(b));
    tags.forEach((t) => allTags.add(t));

    const commit: Commit = {
      hash: hash.trim(),
      shortHash: shortHash.trim(),
      parents,
      subject: subject.trim(),
      author: author.trim(),
      relativeDate: relativeDate.trim(),
      refs: refsStr ? refsStr.split(',').map((s) => s.trim()).filter(Boolean) : [],
      branches,
      tags,
      isMerge: parents.length > 1,
    };

    commits.push(commit);
    commitMap.set(commit.hash, commit);
  }

  // Propagate branch labels: walk commit parents and assign branch if they have none
  // Build child -> parent edges and reverse
  const childrenMap = new Map<string, string[]>();
  for (const commit of commits) {
    for (const parent of commit.parents) {
      if (!childrenMap.has(parent)) childrenMap.set(parent, []);
      childrenMap.get(parent)!.push(commit.hash);
    }
  }

  // Propagate branch from children to parents (simple heuristic)
  const hashToBranch = new Map<string, string>();
  for (const commit of commits) {
    if (commit.branches.length > 0) {
      hashToBranch.set(commit.hash, commit.branches[0]);
    }
  }

  // Walk commits in order (they are already newest-first from git log)
  for (const commit of commits) {
    if (!hashToBranch.has(commit.hash)) {
      // Look at children
      const children = childrenMap.get(commit.hash) || [];
      for (const childHash of children) {
        const branch = hashToBranch.get(childHash);
        if (branch) {
          hashToBranch.set(commit.hash, branch);
          break;
        }
      }
    }
    // Assign back
    if (!commit.branches.length && hashToBranch.has(commit.hash)) {
      commit.branches = [hashToBranch.get(commit.hash)!];
    }
  }

  return {
    commits,
    commitMap,
    branches: Array.from(allBranches),
    tags: Array.from(allTags),
  };
}
