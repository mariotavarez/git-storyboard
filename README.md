# git-storyboard

> Generate beautiful, interactive visual diagrams of your Git repository history — branches, merges, commits, and tags — as a self-contained HTML file, Mermaid diagram, or JSON.

<p align="center">
  <img src=".github/demo.svg" alt="git-storyboard demo" />
</p>

---

## Why git-storyboard?

Git history is a story. `git log --graph` tells it in ASCII art. `git-storyboard` turns it into a **dark-themed, interactive diagram** you can share, embed, or screenshot.

**Use cases:**

- **Onboarding new developers** — Show them the real shape of your repository at a glance, explain branching strategy without words.
- **Code reviews** — Attach a visual history snapshot to your PR or release notes.
- **Documentation** — Embed a Mermaid diagram in Notion, GitHub wiki, or your internal docs.
- **CI/CD releases** — Auto-generate a diagram on every release and attach it as an artifact (see CI tip below).
- **Teaching Git** — Explain merge vs rebase, feature branches, and hotfixes with a real visual.

---

## Quick start

```bash
npx git-storyboard
```

Opens `git-storyboard.html` with your repo's full visual history. No install required.

```bash
npx git-storyboard --open
```

Generates the HTML and immediately opens it in your default browser.

---

## Options

| Flag | Default | Description |
|---|---|---|
| `--format=html\|mermaid\|json` | `html` | Output format |
| `--output=<file>` | `git-storyboard.html` | Output file path |
| `--limit=<n>` | `50` | Max number of commits to show |
| `--branch=<name>` | _(all branches)_ | Focus on a specific branch and its ancestors |
| `--open` | `false` | Open HTML file in browser after generation |
| `--help`, `-h` | | Show help |

### Examples

```bash
# Default HTML output
npx git-storyboard

# Open in browser immediately
npx git-storyboard --open

# Show last 100 commits
npx git-storyboard --limit=100

# Focus on main branch only
npx git-storyboard --branch=main

# Mermaid diagram (paste into GitHub/Notion)
npx git-storyboard --format=mermaid --output=DIAGRAM.md

# JSON export (for custom tooling)
npx git-storyboard --format=json --output=graph.json

# Custom output path
npx git-storyboard --output=docs/history.html
```

---

## Output formats

### HTML (default)

A self-contained single HTML file — no external dependencies, no server needed. Features:

- **Dark GitHub theme** (`#0d1117` background)
- **Color-coded branches**: `main`/`master` = blue, `feat/*` = green, `fix/*` = red, `release/*` = orange, and more
- **Lanes**: each branch gets its own horizontal lane with a colored guide line
- **Merge commits** are visually distinct (larger circle with glow)
- **Tags** shown as yellow badges above commits
- **Hover tooltips**: shows commit hash, full message, author, and relative date
- **Responsive & horizontally scrollable** for large repos

### Mermaid

A `gitGraph` Mermaid diagram you can paste directly into:

- GitHub Markdown (renders natively in issues, PRs, wikis)
- Notion
- Any tool that supports Mermaid

Example output:

````markdown
```mermaid
gitGraph
  branch main
  checkout main
  commit id: "a1b2c3: Initial commit"
  branch feat/login
  checkout feat/login
  commit id: "d4e5f6: Add login form"
  commit id: "g7h8i9: Add auth validation"
  checkout main
  merge feat/login id: "j0k1l2: Merge feat/login"
  branch fix/bug
  checkout fix/bug
  commit id: "m3n4o5: Fix null pointer in auth"
  checkout main
  merge fix/bug id: "p6q7r8: Merge fix/bug" tag: "v1.0.0"
  commit id: "s9t0u1: Bump version"
```
````

### JSON

Raw graph data — useful for custom renderers, integrations, or analysis:

```json
{
  "commits": [...],
  "branches": ["main", "feat/login", "fix/bug"],
  "tags": ["v1.0.0"],
  "lanes": [...],
  "nodes": [...],
  "edges": [...]
}
```

---

## Add to CI — Generate diagrams on every release

Add this to your GitHub Actions release workflow to auto-generate and attach a visual diagram:

```yaml
# .github/workflows/release.yml
- name: Generate git-storyboard diagram
  run: npx git-storyboard --format=html --output=release-diagram.html --limit=100

- name: Upload diagram artifact
  uses: actions/upload-artifact@v4
  with:
    name: git-history-diagram
    path: release-diagram.html
```

Or for Mermaid in release notes:

```yaml
- name: Generate Mermaid diagram
  run: npx git-storyboard --format=mermaid --output=DIAGRAM.md

- name: Append diagram to release notes
  run: cat DIAGRAM.md >> RELEASE_NOTES.md
```

---

## Design

See [DESIGN.md](DESIGN.md) for architecture decisions, algorithm details, and the design philosophy behind git-storyboard.

---

## How it works

1. Runs `git log --all --format="%H|%h|%P|%s|%an|%ar|%D"` to capture structured commit data
2. Parses the output into a **commit graph** (nodes + parent edges)
3. **Layout algorithm**: assigns each commit to a lane based on its branch, propagating branch labels through the ancestry chain
4. **Renderer**: converts the layout graph to the target format:
   - HTML: generates an inline SVG with lane backgrounds, bezier merge curves, interactive circles, and a floating tooltip
   - Mermaid: emits a `gitGraph` block walking commits chronologically
   - JSON: serializes the full graph data structure

**Zero runtime dependencies** — uses only Node.js built-ins (`child_process`, `fs`, `path`).

---

## Requirements

- Node.js 20+
- A Git repository

---

## License

MIT © [mariotavarez](https://github.com/mariotavarez)
