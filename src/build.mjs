import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const SRC_DIR = path.dirname(fileURLToPath(import.meta.url));
const OUT_DIR = path.resolve(SRC_DIR, '..');
const OUT_FILES = [
  path.join(OUT_DIR, 'pixel-life-sim.html'),
  path.join(OUT_DIR, 'index.html'),
];

const requiredFiles = ['styles.css', 'sprites.js', 'audio.js', 'sim.js', 'ui.js'];
for (const name of requiredFiles) {
  const full = path.join(SRC_DIR, name);
  if (!fs.existsSync(full)) {
    throw new Error(`Missing required source file: ${full}`);
  }
}

const css = fs.readFileSync(path.join(SRC_DIR, 'styles.css'), 'utf8');
const scripts = ['sprites.js', 'audio.js', 'sim.js', 'ui.js'].map((name) => ({
  name,
  code: fs.readFileSync(path.join(SRC_DIR, name), 'utf8'),
}));

function safeInlineScript(code) {
  return code.replace(/<\/(script)/gi, '<\\/$1');
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>像素小屋 · Pixel Life Sim</title>
  <style>
${css}
  </style>
</head>
<body>
  <div id="app" class="app-shell"></div>
${scripts
  .map(
    (s) => `  <script data-module="${s.name}">
${safeInlineScript(s.code)}
  </script>`
  )
  .join('\n')}
</body>
</html>
`;

// Verify zero external http:// or https:// references
const urlMatches = html.match(/https?:\/\/[^\s"'<>)]+/gi);
if (urlMatches && urlMatches.length > 0) {
  throw new Error(`External URLs found in output HTML: ${urlMatches.join(', ')}`);
}

fs.mkdirSync(OUT_DIR, { recursive: true });
for (const outFile of OUT_FILES) {
  fs.writeFileSync(outFile, html, 'utf8');
}

// Extract all <script> blocks from the built HTML and run node --check
const scriptRegex = /<script\b[^>]*>([\s\S]*?)<\/script>/gi;
let match;
let idx = 0;
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'pixel-life-sim-check-'));
try {
  while ((match = scriptRegex.exec(html)) !== null) {
    idx += 1;
    const tmpFile = path.join(tmpDir, `block-${idx}.js`);
    fs.writeFileSync(tmpFile, match[1], 'utf8');
    execFileSync(process.execPath, ['--check', tmpFile], { stdio: 'pipe' });
  }
} finally {
  fs.rmSync(tmpDir, { recursive: true, force: true });
}

if (idx !== scripts.length) {
  throw new Error(`Expected ${scripts.length} script blocks, verified ${idx}`);
}

const bytes = Buffer.byteLength(html, 'utf8');
console.log(`Built ${OUT_FILES.join(' & ')} (${bytes} bytes), verified ${idx} <script> blocks and 0 external URLs.`);
