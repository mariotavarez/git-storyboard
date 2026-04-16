const COMMIT_RADIUS = 10;
const LANE_HEIGHT = 60;
const COMMIT_SPACING = 80;
const PADDING_LEFT = 200;
const PADDING_TOP = 60;
const PADDING_BOTTOM = 40;
function escapeHtml(s) {
    return s
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}
function buildSvgContent(layout, repoName) {
    const { nodes, edges, lanes } = layout;
    if (nodes.length === 0) {
        return { svg: '<text fill="#8b949e" x="20" y="30">No commits found.</text>', width: 400, height: 60 };
    }
    const maxX = Math.max(...nodes.map((n) => n.x));
    const maxLane = Math.max(...nodes.map((n) => n.lane));
    const svgWidth = PADDING_LEFT + (maxX + 1) * COMMIT_SPACING + 100;
    const svgHeight = PADDING_TOP + (maxLane + 1) * LANE_HEIGHT + PADDING_BOTTOM;
    // Compute pixel positions
    const nodePos = new Map();
    for (const node of nodes) {
        const cx = PADDING_LEFT + node.x * COMMIT_SPACING;
        const cy = PADDING_TOP + node.lane * LANE_HEIGHT;
        nodePos.set(node.commit.hash, { cx, cy });
    }
    const svgParts = [];
    // Draw lane background stripes
    for (const lane of lanes) {
        const cy = PADDING_TOP + lane.index * LANE_HEIGHT;
        svgParts.push(`<rect x="0" y="${cy - LANE_HEIGHT / 2}" width="${svgWidth}" height="${LANE_HEIGHT}" fill="${lane.color}10" />`);
        // Lane label on the left
        svgParts.push(`<text x="12" y="${cy + 5}" fill="${lane.color}" font-size="12" font-family="'SF Mono', 'Fira Code', monospace" font-weight="600" opacity="0.9">${escapeHtml(lane.name)}</text>`);
        // Horizontal guide line
        svgParts.push(`<line x1="${PADDING_LEFT - 20}" y1="${cy}" x2="${svgWidth - 10}" y2="${cy}" stroke="${lane.color}" stroke-width="1" stroke-dasharray="4 6" opacity="0.25" />`);
    }
    // Draw edges
    for (const edge of edges) {
        const from = nodePos.get(edge.from);
        const to = nodePos.get(edge.to);
        if (!from || !to)
            continue;
        const fromLane = lanes[edge.fromLane];
        const toLane = lanes[edge.toLane];
        const color = fromLane?.color || '#8b949e';
        if (edge.fromLane === edge.toLane) {
            // Straight horizontal line
            svgParts.push(`<line x1="${from.cx}" y1="${from.cy}" x2="${to.cx}" y2="${to.cy}" stroke="${color}" stroke-width="2" opacity="0.7" />`);
        }
        else {
            // Curved path for cross-lane merges
            const midX = (from.cx + to.cx) / 2;
            svgParts.push(`<path d="M ${from.cx} ${from.cy} C ${midX} ${from.cy}, ${midX} ${to.cy}, ${to.cx} ${to.cy}" fill="none" stroke="${color}" stroke-width="2" opacity="0.6" />`);
        }
    }
    // Draw commit circles + tags
    const commitDataAttrs = [];
    for (const node of nodes) {
        const pos = nodePos.get(node.commit.hash);
        if (!pos)
            continue;
        const { cx, cy } = pos;
        const commit = node.commit;
        const color = node.laneColor;
        const isMerge = commit.isMerge;
        const r = isMerge ? COMMIT_RADIUS + 2 : COMMIT_RADIUS;
        const dataAttrs = [
            `data-hash="${escapeHtml(commit.shortHash)}"`,
            `data-subject="${escapeHtml(commit.subject)}"`,
            `data-author="${escapeHtml(commit.author)}"`,
            `data-date="${escapeHtml(commit.relativeDate)}"`,
            `data-branches="${escapeHtml(commit.branches.join(', '))}"`,
            `data-tags="${escapeHtml(commit.tags.join(', '))}"`,
        ].join(' ');
        // Shadow for depth
        svgParts.push(`<circle cx="${cx}" cy="${cy}" r="${r + 3}" fill="black" opacity="0.3" />`);
        // Outer glow for merges
        if (isMerge) {
            svgParts.push(`<circle cx="${cx}" cy="${cy}" r="${r + 4}" fill="none" stroke="${color}" stroke-width="2" opacity="0.4" />`);
        }
        // Main commit circle
        svgParts.push(`<circle class="commit-node" cx="${cx}" cy="${cy}" r="${r}" fill="${color}" stroke="${color}" stroke-width="2" ${dataAttrs} style="cursor:pointer" />`);
        // Inner dot for non-merges
        if (!isMerge) {
            svgParts.push(`<circle cx="${cx}" cy="${cy}" r="3" fill="#0d1117" pointer-events="none" />`);
        }
        else {
            // Diamond inner shape for merges
            svgParts.push(`<polygon points="${cx},${cy - 5} ${cx + 5},${cy} ${cx},${cy + 5} ${cx - 5},${cy}" fill="#0d1117" pointer-events="none" />`);
        }
        // Tag badges
        let tagOffsetX = 0;
        for (const tag of commit.tags) {
            const tagLabel = escapeHtml(tag);
            const tagWidth = tagLabel.length * 7 + 12;
            svgParts.push(`<g transform="translate(${cx + tagOffsetX - tagWidth / 2}, ${cy - r - 22})">
          <rect rx="4" ry="4" width="${tagWidth}" height="16" fill="#e3b341" opacity="0.9" />
          <text x="${tagWidth / 2}" y="11" text-anchor="middle" fill="#0d1117" font-size="9" font-family="'SF Mono', 'Fira Code', monospace" font-weight="700">${tagLabel}</text>
        </g>`);
            tagOffsetX += tagWidth + 4;
        }
        // Branch labels on top of node (if commit has a branch label and it's the first commit on that branch)
        if (commit.branches.length > 0 && node.x > 0) {
            const lane = lanes.find((l) => l.name === commit.branches[0]);
            if (lane && lane.commits[lane.commits.length - 1] === commit.hash) {
                const label = escapeHtml(commit.branches[0]);
                const labelWidth = label.length * 7 + 16;
                svgParts.push(`<g transform="translate(${cx - labelWidth / 2}, ${cy + r + 6})">
            <rect rx="4" ry="4" width="${labelWidth}" height="16" fill="${color}" opacity="0.15" stroke="${color}" stroke-width="1" />
            <text x="${labelWidth / 2}" y="11" text-anchor="middle" fill="${color}" font-size="9" font-family="'SF Mono', 'Fira Code', monospace">${label}</text>
          </g>`);
            }
        }
    }
    return {
        svg: svgParts.join('\n'),
        width: svgWidth,
        height: svgHeight,
    };
}
export function renderHtml(graph, layout, repoName) {
    const { svg, width, height } = buildSvgContent(layout, repoName);
    const generatedAt = new Date().toISOString();
    const totalCommits = graph.commits.length;
    const totalBranches = graph.branches.length;
    const totalTags = graph.tags.length;
    // Serialize layout data for JS
    const layoutDataJson = JSON.stringify({
        nodes: layout.nodes.map((n) => ({
            hash: n.commit.hash,
            shortHash: n.commit.shortHash,
            subject: n.commit.subject,
            author: n.commit.author,
            relativeDate: n.commit.relativeDate,
            branches: n.commit.branches,
            tags: n.commit.tags,
            isMerge: n.commit.isMerge,
            laneColor: n.laneColor,
        })),
        lanes: layout.lanes,
    });
    return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>git-storyboard — ${escapeHtml(repoName)}</title>
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }

    :root {
      --bg: #0d1117;
      --surface: #161b22;
      --border: #30363d;
      --text: #c9d1d9;
      --muted: #8b949e;
      --blue: #58a6ff;
      --green: #3fb950;
      --red: #f85149;
      --yellow: #e3b341;
      --purple: #d2a8ff;
    }

    body {
      background: var(--bg);
      color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      min-height: 100vh;
      overflow-x: hidden;
    }

    header {
      position: sticky;
      top: 0;
      z-index: 100;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 12px 24px;
      display: flex;
      align-items: center;
      gap: 16px;
    }

    .logo {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .logo svg { flex-shrink: 0; }

    .logo h1 {
      font-size: 18px;
      font-weight: 700;
      color: #fff;
      letter-spacing: -0.5px;
    }

    .logo .repo-name {
      color: var(--blue);
    }

    .stats {
      display: flex;
      gap: 20px;
      margin-left: auto;
    }

    .stat {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 13px;
      color: var(--muted);
    }

    .stat strong {
      color: var(--text);
      font-weight: 600;
    }

    .stat-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      display: inline-block;
    }

    .legend {
      display: flex;
      flex-wrap: wrap;
      gap: 12px;
      padding: 12px 24px;
      border-bottom: 1px solid var(--border);
      background: var(--bg);
    }

    .legend-item {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 12px;
      color: var(--muted);
      font-family: 'SF Mono', 'Fira Code', 'Cascadia Code', monospace;
    }

    .legend-circle {
      width: 10px;
      height: 10px;
      border-radius: 50%;
      flex-shrink: 0;
    }

    .graph-container {
      overflow-x: auto;
      overflow-y: auto;
      padding: 24px;
      max-height: calc(100vh - 140px);
      scrollbar-width: thin;
      scrollbar-color: var(--border) transparent;
    }

    .graph-container::-webkit-scrollbar {
      height: 6px;
      width: 6px;
    }

    .graph-container::-webkit-scrollbar-track { background: transparent; }
    .graph-container::-webkit-scrollbar-thumb {
      background: var(--border);
      border-radius: 3px;
    }

    .graph-svg {
      display: block;
      min-width: 100%;
    }

    .commit-node {
      transition: r 0.15s ease, filter 0.15s ease;
    }

    .commit-node:hover {
      filter: brightness(1.4) drop-shadow(0 0 6px currentColor);
    }

    /* Tooltip */
    #tooltip {
      position: fixed;
      z-index: 200;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 8px;
      padding: 12px 14px;
      min-width: 220px;
      max-width: 340px;
      box-shadow: 0 8px 24px rgba(0,0,0,0.6);
      pointer-events: none;
      opacity: 0;
      transform: translateY(4px);
      transition: opacity 0.15s ease, transform 0.15s ease;
    }

    #tooltip.visible {
      opacity: 1;
      transform: translateY(0);
    }

    .tt-hash {
      font-family: 'SF Mono', 'Fira Code', monospace;
      font-size: 12px;
      color: var(--blue);
      margin-bottom: 6px;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .tt-hash .merge-badge {
      background: var(--purple);
      color: #0d1117;
      font-size: 9px;
      font-weight: 700;
      padding: 1px 5px;
      border-radius: 3px;
      text-transform: uppercase;
    }

    .tt-subject {
      font-size: 13px;
      color: #fff;
      font-weight: 600;
      line-height: 1.4;
      margin-bottom: 8px;
      word-break: break-word;
    }

    .tt-meta {
      font-size: 11px;
      color: var(--muted);
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .tt-meta span {
      display: flex;
      align-items: flex-start;
      gap: 4px;
    }

    .tt-meta .label {
      color: var(--muted);
      flex-shrink: 0;
    }

    .tt-meta .value {
      color: var(--text);
    }

    .tt-branches {
      display: flex;
      flex-wrap: wrap;
      gap: 4px;
      margin-top: 8px;
    }

    .tt-branch-tag {
      font-size: 10px;
      font-family: 'SF Mono', 'Fira Code', monospace;
      padding: 1px 6px;
      border-radius: 3px;
      font-weight: 600;
    }

    .branch-tag-branch {
      background: rgba(88, 166, 255, 0.15);
      border: 1px solid rgba(88, 166, 255, 0.35);
      color: var(--blue);
    }

    .branch-tag-tag {
      background: rgba(227, 179, 65, 0.15);
      border: 1px solid rgba(227, 179, 65, 0.35);
      color: var(--yellow);
    }

    footer {
      text-align: center;
      padding: 16px;
      color: var(--muted);
      font-size: 12px;
      border-top: 1px solid var(--border);
    }

    footer a {
      color: var(--blue);
      text-decoration: none;
    }

    footer a:hover { text-decoration: underline; }

    @media (max-width: 600px) {
      header { flex-wrap: wrap; }
      .stats { margin-left: 0; }
    }
  </style>
</head>
<body>

<header>
  <div class="logo">
    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="5" cy="12" r="2.5" fill="#3fb950"/>
      <circle cx="12" cy="6" r="2.5" fill="#58a6ff"/>
      <circle cx="19" cy="12" r="2.5" fill="#58a6ff"/>
      <circle cx="12" cy="18" r="2.5" fill="#f85149"/>
      <line x1="7.5" y1="12" x2="9.5" y2="12" stroke="#3fb950" stroke-width="1.5"/>
      <line x1="14.5" y1="12" x2="16.5" y2="12" stroke="#58a6ff" stroke-width="1.5"/>
      <line x1="12" y1="8.5" x2="12" y2="9.5" stroke="#58a6ff" stroke-width="1.5"/>
      <line x1="12" y1="14.5" x2="12" y2="15.5" stroke="#f85149" stroke-width="1.5"/>
      <line x1="7" y1="10.5" x2="10.5" y2="7.5" stroke="#8b949e" stroke-width="1.5"/>
      <line x1="13.5" y1="7.5" x2="17" y2="10.5" stroke="#8b949e" stroke-width="1.5"/>
    </svg>
    <h1>git-storyboard &mdash; <span class="repo-name">${escapeHtml(repoName)}</span></h1>
  </div>
  <div class="stats">
    <div class="stat">
      <span class="stat-dot" style="background:#58a6ff"></span>
      <strong>${totalCommits}</strong> commits
    </div>
    <div class="stat">
      <span class="stat-dot" style="background:#3fb950"></span>
      <strong>${totalBranches}</strong> branches
    </div>
    ${totalTags > 0 ? `<div class="stat"><span class="stat-dot" style="background:#e3b341"></span><strong>${totalTags}</strong> tags</div>` : ''}
  </div>
</header>

<div class="legend" id="legend"></div>

<div class="graph-container">
  <svg
    class="graph-svg"
    viewBox="0 0 ${width} ${height}"
    width="${width}"
    height="${height}"
    xmlns="http://www.w3.org/2000/svg"
    id="mainSvg"
  >
    <defs>
      <filter id="glow">
        <feGaussianBlur stdDeviation="3" result="coloredBlur"/>
        <feMerge><feMergeNode in="coloredBlur"/><feMergeNode in="SourceGraphic"/></feMerge>
      </filter>
    </defs>
    ${svg}
  </svg>
</div>

<div id="tooltip"></div>

<footer>
  Generated by <a href="https://github.com/mariotavarez/git-storyboard" target="_blank">git-storyboard</a>
  &middot; ${generatedAt}
</footer>

<script>
(function () {
  const layoutData = ${layoutDataJson};
  const tooltip = document.getElementById('tooltip');
  const legend = document.getElementById('legend');

  // Build legend
  layoutData.lanes.forEach(lane => {
    const item = document.createElement('div');
    item.className = 'legend-item';
    item.innerHTML = \`<span class="legend-circle" style="background:\${lane.color}"></span>\${lane.name}\`;
    legend.appendChild(item);
  });

  // Build commit lookup
  const commitByHash = {};
  layoutData.nodes.forEach(n => { commitByHash[n.hash] = n; });

  function positionTooltip(x, y) {
    const ttW = tooltip.offsetWidth || 260;
    const ttH = tooltip.offsetHeight || 120;
    let left = x + 16;
    let top = y + 16;
    if (left + ttW > window.innerWidth - 8) left = x - ttW - 16;
    if (top + ttH > window.innerHeight - 8) top = y - ttH - 16;
    tooltip.style.left = left + 'px';
    tooltip.style.top = top + 'px';
  }

  document.getElementById('mainSvg').addEventListener('mousemove', function(e) {
    const target = e.target.closest('.commit-node');
    if (!target) {
      tooltip.classList.remove('visible');
      return;
    }

    const hash = target.dataset.hash;
    const subject = target.dataset.subject;
    const author = target.dataset.author;
    const date = target.dataset.date;
    const branches = target.dataset.branches;
    const tags = target.dataset.tags;
    const node = layoutData.nodes.find(n => n.shortHash === hash);

    const isMerge = node && node.isMerge;

    let badgesHtml = '';
    if (branches) {
      branches.split(', ').filter(Boolean).forEach(b => {
        const color = node ? node.laneColor : '#58a6ff';
        badgesHtml += \`<span class="tt-branch-tag branch-tag-branch" style="background:rgba(\${hexToRgb(color)},0.15);border-color:rgba(\${hexToRgb(color)},0.4);color:\${color}">\${escHtml(b)}</span>\`;
      });
    }
    if (tags) {
      tags.split(', ').filter(Boolean).forEach(t => {
        badgesHtml += \`<span class="tt-branch-tag branch-tag-tag">\${escHtml(t)}</span>\`;
      });
    }

    tooltip.innerHTML = \`
      <div class="tt-hash">
        \${escHtml(hash)}
        \${isMerge ? '<span class="merge-badge">merge</span>' : ''}
      </div>
      <div class="tt-subject">\${escHtml(subject)}</div>
      <div class="tt-meta">
        <span><span class="label">author</span><span class="value">\${escHtml(author)}</span></span>
        <span><span class="label">date&nbsp;&nbsp;</span><span class="value">\${escHtml(date)}</span></span>
      </div>
      \${badgesHtml ? '<div class="tt-branches">' + badgesHtml + '</div>' : ''}
    \`;

    tooltip.classList.add('visible');
    positionTooltip(e.clientX, e.clientY);
  });

  document.getElementById('mainSvg').addEventListener('mouseleave', function() {
    tooltip.classList.remove('visible');
  });

  function escHtml(s) {
    if (!s) return '';
    return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  }

  function hexToRgb(hex) {
    const r = parseInt(hex.slice(1,3),16);
    const g = parseInt(hex.slice(3,5),16);
    const b = parseInt(hex.slice(5,7),16);
    return r + ',' + g + ',' + b;
  }
})();
</script>
</body>
</html>`;
}
//# sourceMappingURL=html.js.map