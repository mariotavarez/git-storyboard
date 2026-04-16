import type { CommitGraph, LayoutGraph } from '../types.js';

export function renderJson(graph: CommitGraph, layout: LayoutGraph): string {
  return JSON.stringify(
    {
      commits: graph.commits,
      branches: graph.branches,
      tags: graph.tags,
      lanes: layout.lanes,
      nodes: layout.nodes.map((n) => ({
        hash: n.commit.hash,
        shortHash: n.commit.shortHash,
        subject: n.commit.subject,
        author: n.commit.author,
        relativeDate: n.commit.relativeDate,
        branches: n.commit.branches,
        tags: n.commit.tags,
        isMerge: n.commit.isMerge,
        lane: n.lane,
        laneColor: n.laneColor,
        x: n.x,
        y: n.y,
      })),
      edges: layout.edges,
    },
    null,
    2
  );
}
