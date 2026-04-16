#!/usr/bin/env node
import { writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { execSync } from 'node:child_process';
import { isGitRepo, getGitRoot, runGitLog, getRepoName } from './git.js';
import { parseGitLog } from './parser.js';
import { buildLayout } from './layout.js';
import { renderHtml } from './renderers/html.js';
import { renderMermaid } from './renderers/mermaid.js';
import { renderJson } from './renderers/json.js';
function printHelp() {
    console.log(`
  git-storyboard — Visual Git history diagrams

  Usage:
    npx git-storyboard [options]

  Options:
    --format=html|mermaid|json   Output format (default: html)
    --output=<file>              Output file path (default: git-storyboard.html)
    --limit=<n>                  Max commits to show (default: 50)
    --branch=<name>              Focus on a specific branch and its ancestors
    --open                       Open HTML file in browser after generation
    --help, -h                   Show this help

  Examples:
    npx git-storyboard
    npx git-storyboard --format=mermaid --output=diagram.md
    npx git-storyboard --limit=100 --open
    npx git-storyboard --branch=main --format=json
`);
}
function parseArgs(argv) {
    const args = argv.slice(2);
    const opts = {
        format: 'html',
        output: 'git-storyboard.html',
        limit: 50,
        branch: undefined,
        open: false,
        help: false,
    };
    for (const arg of args) {
        if (arg === '--help' || arg === '-h') {
            opts.help = true;
        }
        else if (arg.startsWith('--format=')) {
            const val = arg.slice('--format='.length);
            if (['html', 'mermaid', 'json'].includes(val)) {
                opts.format = val;
            }
            else {
                console.error(`Unknown format: ${val}. Use html, mermaid, or json.`);
                process.exit(1);
            }
        }
        else if (arg.startsWith('--output=')) {
            opts.output = arg.slice('--output='.length);
        }
        else if (arg.startsWith('--limit=')) {
            const n = parseInt(arg.slice('--limit='.length), 10);
            if (isNaN(n) || n < 1) {
                console.error('--limit must be a positive integer.');
                process.exit(1);
            }
            opts.limit = n;
        }
        else if (arg.startsWith('--branch=')) {
            opts.branch = arg.slice('--branch='.length);
        }
        else if (arg === '--open') {
            opts.open = true;
        }
        else {
            console.error(`Unknown option: ${arg}`);
            printHelp();
            process.exit(1);
        }
    }
    // Auto-set output extension based on format
    if (!argv.some((a) => a.startsWith('--output='))) {
        if (opts.format === 'mermaid')
            opts.output = 'git-storyboard.md';
        else if (opts.format === 'json')
            opts.output = 'git-storyboard.json';
    }
    return opts;
}
async function main() {
    const opts = parseArgs(process.argv);
    if (opts.help) {
        printHelp();
        return;
    }
    const cwd = process.cwd();
    if (!isGitRepo(cwd)) {
        console.error('Error: Not inside a Git repository. Please run from within a Git project.');
        process.exit(1);
    }
    const repoRoot = getGitRoot(cwd);
    const repoName = getRepoName(repoRoot);
    console.log(`\n  git-storyboard\n`);
    console.log(`  Repository : ${repoName}`);
    console.log(`  Format     : ${opts.format}`);
    console.log(`  Limit      : ${opts.limit} commits`);
    if (opts.branch)
        console.log(`  Branch     : ${opts.branch}`);
    console.log('');
    console.log('  Reading git history...');
    const rawLog = runGitLog({ limit: opts.limit, branch: opts.branch, cwd: repoRoot });
    if (!rawLog.trim()) {
        console.error('  No commits found. Is this a new empty repo?');
        process.exit(1);
    }
    console.log('  Parsing commit graph...');
    const graph = parseGitLog(rawLog);
    console.log(`  Found ${graph.commits.length} commits, ${graph.branches.length} branches, ${graph.tags.length} tags`);
    console.log('  Building layout...');
    const layout = buildLayout(graph);
    console.log('  Rendering output...');
    let content;
    if (opts.format === 'html') {
        content = renderHtml(graph, layout, repoName);
    }
    else if (opts.format === 'mermaid') {
        content = renderMermaid(graph, layout);
    }
    else {
        content = renderJson(graph, layout);
    }
    const outputPath = resolve(cwd, opts.output);
    writeFileSync(outputPath, content, 'utf-8');
    console.log(`\n  Generated: ${outputPath}`);
    if (opts.open && opts.format === 'html') {
        const platform = process.platform;
        const openCmd = platform === 'darwin'
            ? `open "${outputPath}"`
            : platform === 'win32'
                ? `start "" "${outputPath}"`
                : `xdg-open "${outputPath}"`;
        try {
            execSync(openCmd, { stdio: 'ignore' });
            console.log('  Opened in browser.');
        }
        catch {
            console.log('  Could not open browser automatically.');
        }
    }
    console.log('');
}
main().catch((err) => {
    console.error('Fatal error:', err.message);
    process.exit(1);
});
//# sourceMappingURL=index.js.map