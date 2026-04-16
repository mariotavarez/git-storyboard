# DESIGN.md — git-storyboard

> Architecture decisions, algorithm design, and engineering philosophy.

---

## Overview

`git-storyboard` is a zero-dependency Node.js CLI that transforms raw `git log` output into visual diagrams. It is built around three core principles:

1. **Portability** — The HTML output is fully self-contained. One file, no CDN, no framework.
2. **Simplicity** — No runtime dependencies. No build-time magic. TypeScript → Node ESM.
3. **Clarity** — The output should make Git history *immediately legible* — to a new developer, a reviewer, or a non-technical stakeholder.

---

## File structure

```
src/
  index.ts         CLI entry point: arg parsing, orchestration
  git.ts           Shell out to git, detect repo state
  parser.ts        Parse git log output → CommitGraph
  layout.ts        CommitGraph → LayoutGraph (assign lanes + positions)
  types.ts         Shared TypeScript interfaces
  renderers/
    html.ts        SVG-based interactive HTML renderer
    mermaid.ts     Mermaid gitGraph renderer
    json.ts        Raw JSON serializer
```

---

## Data model

```
CommitGraph
  commits: Commit[]          — ordered newest-first (git log default)
  commitMap: Map<hash, Commit>
  branches: string[]
  tags: string[]

Commit
  hash, shortHash            — full and abbreviated SHA
  parents: string[]          — 2 parents = merge commit
  subject                    — first line of commit message
  author, relativeDate
  branches: string[]         — branch refs pointing to this commit
  tags: string[]             — tag refs
  isMerge: boolean           — parents.length > 1

LayoutGraph
  nodes: LayoutNode[]        — commits with pixel positions (x, y = lane index)
  edges: Edge[]              — parent relationships with lane info
  lanes: Lane[]              — ordered list of branches with colors
```

---

## Layout algorithm

The layout algorithm assigns each commit to a **horizontal lane** (one lane per branch):

1. Walk commits in git-log order (newest first)
2. On first encounter of a branch ref, create a new lane with a deterministic color
3. Assign each commit to the lane of its first-listed branch ref
4. For commits with no branch label, propagate the branch from their children (walk downward in the ancestry chain) — this handles commits that are on a branch but not the branch tip

Commits are then placed on a 2D grid:
- **X axis** = chronological order (reversed so oldest is leftmost)
- **Y axis** = lane index

Edges between parent/child commits are rendered as:
- Straight horizontal `<line>` when same lane
- Cubic bezier `<path>` when crossing lanes (merge/branch points)

---

## Color system

Branch colors follow a semantic convention:

| Pattern | Color | Rationale |
|---|---|---|
| `main`, `master` | `#58a6ff` (blue) | Primary branch — GitHub blue |
| `feat/*`, `feature/*` | `#3fb950` (green) | Addition — GitHub green (additions) |
| `fix/*`, `hotfix/*`, `bugfix/*` | `#f85149` (red) | Deletion/fix — GitHub red (deletions) |
| `release/*` | `#ffa657` (orange) | Milestone — warm accent |
| `develop`, `dev` | `#d2a8ff` (purple) | Integration branch |
| `docs/*` | `#e3b341` (yellow) | Documentation |
| `chore/*` | `#8b949e` (gray) | Maintenance — de-emphasized |
| Others | Rotating palette | 10-color cycle |

Colors are sourced from [GitHub's Primer design system](https://primer.style/primitives/colors) to feel native in a dev context.

---

## HTML renderer

The HTML renderer builds an inline SVG. Design choices:

- **No canvas** — SVG allows hover events per element without coordinate math
- **SVG `<circle>` with `data-*` attributes** — tooltip data lives on the DOM element, not in a separate lookup
- **Inline CSS/JS** — single-file portability; the output can be emailed, dropped in Notion, or committed to git
- **CSS custom properties** — easy to theme; all colors defined in `:root`
- **Sticky header** — repo name + stats visible while scrolling horizontally through a large repo
- **Overflow scroll** — handles repos with hundreds of commits gracefully

### Tooltip

The tooltip is a `position:fixed` div updated on `mousemove` over the SVG. It reads `data-*` attributes from the hovered `.commit-node` element and repositions itself to avoid viewport edges.

---

## Mermaid renderer

Mermaid's `gitGraph` syntax is limited — it doesn't support true multi-parent merges or arbitrary branch colors. The renderer does a best-effort walk:

1. Walk commits chronologically (reversed from git-log order)
2. Track `currentBranch`; emit `branch X` / `checkout X` when switching
3. Emit `commit id: "hash: subject"` for regular commits
4. Emit `merge ...` for merge commits (approximation)
5. Add `tag: "..."` for tagged commits

The output is wrapped in a fenced ` ```mermaid ` block for direct paste into GitHub Markdown.

---

## Parsing heuristic: branch propagation

`git log --format="%D"` only emits ref names for **branch tip commits**. Commits that are ancestors of the branch tip but not the tip itself have empty `%D` fields. To make the diagram useful, we propagate branch labels backward through the ancestry:

```
hashToBranch: Map<hash, branchName>

1. Pre-populate from commits that have explicit branch refs
2. For each commit without a branch:
   a. Look at its children (commits that list it as a parent)
   b. If any child has a known branch, inherit it
```

This is a greedy O(n) heuristic. It works well for linear histories and simple branching. For complex octopus merges or heavily rebased histories, some commits may show on the wrong lane — acceptable for a visualization tool.

---

## Design inspiration

- **GitHub's commit graph** — The lane + circle model is the canonical mental model for Git history. We made it interactive and portable.
- **VoltAgent** — Clean dark-themed developer tooling with high information density.
- **[awesome-design-md](https://github.com/nickvdyck/awesome-design-md)** — Design documents as first-class artifacts in open source repos.

---

## Future work

- `--since` / `--until` date filtering
- Click-to-filter by branch
- Export as PNG via headless Chrome
- `--remote` flag to fetch and visualize a remote repo without cloning
- VS Code extension
