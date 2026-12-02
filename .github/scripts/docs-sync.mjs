// Pushes this repo's docs folders to the docs platform. Node 20+, no dependencies.
// Usage: node .github/scripts/docs-sync.mjs check|sync
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {pathToFileURL} from 'node:url';

const MAX_IMAGE = 10 * 1024 * 1024;
const MAX_MD = 1024 * 1024;
const MAX_FILES = 2000;
const IMAGE_TYPES = {
  '.png': ['image/png', (b) => b.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))],
  '.jpg': ['image/jpeg', (b) => b.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))],
  '.jpeg': ['image/jpeg', (b) => b.subarray(0, 3).equals(Buffer.from('ffd8ff', 'hex'))],
  '.gif': ['image/gif', (b) => ['GIF87a', 'GIF89a'].includes(b.subarray(0, 6).toString('latin1'))],
  '.webp': ['image/webp', (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
};

export function walkFolder(root, folder) {
  const files = [];
  const images = [];
  const problems = [];
  if (path.isAbsolute(folder) || folder.split(/[\\/]/).includes('..')) {
    return {files, images, problems: [{path: folder, message: 'folder must be a relative path without ..'}]};
  }
  const base = path.join(root, folder);
  const walk = (dir, rel) => {
    for (const name of fs.readdirSync(dir).sort()) {
      const full = path.join(dir, name);
      const p = rel ? `${rel}/${name}` : name;
      const st = fs.lstatSync(full);
      if (st.isSymbolicLink()) problems.push({path: p, message: 'symlinks are not allowed'});
      else if (st.isDirectory()) walk(full, p);
      else if (!st.isFile()) problems.push({path: p, message: 'not a regular file'});
      else if (name.endsWith('.md') && st.size > MAX_MD) problems.push({path: p, message: 'Markdown file is larger than 1 MB'});
      else if (name.endsWith('.md')) files.push({path: p, text: fs.readFileSync(full, 'utf8')});
      else {
        const type = IMAGE_TYPES[path.extname(name).toLowerCase()];
        if (!type) problems.push({path: p, message: 'only .md files and PNG/JPEG/GIF/WebP images are allowed'});
        else if (st.size > MAX_IMAGE) problems.push({path: p, message: 'image is larger than 10 MB'});
        else {
          const buf = fs.readFileSync(full);
          if (!type[1](buf)) problems.push({path: p, message: `file content is not a valid ${type[0]}`});
          else images.push({path: p, buf, hash: crypto.createHash('sha256').update(buf).digest('hex'), mime: type[0]});
        }
      }
    }
  };
  walk(base, '');
  if (files.length + images.length > MAX_FILES) problems.push({path: folder, message: `more than ${MAX_FILES} files`});
  return {files, images, problems};
}

export function isAncestor(a, b) {
  try {
    execFileSync('git', ['merge-base', '--is-ancestor', a, b], {stdio: 'ignore'});
    return true;
  } catch (e) {
    if (e.status === 1) return false;
    throw e;
  }
}

export function filesForPrs(prs, folder) {
  const prefix = `${folder}/`;
  return prs.map((pr) => ({...pr, files: pr.files.filter((f) => f.startsWith(prefix)).map((f) => f.slice(prefix.length))}));
}

// Best effort: any failure returns null and the caller falls back to the commit's author and message.
export async function lookupPrs({base, head, repo, apiUrl, token, fetch = globalThis.fetch}) {
  if (!token) return null;
  const get = async (url) => {
    const res = await fetch(url, {headers: {Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json'}});
    if (!res.ok) throw new Error(`${res.status} ${url}`);
    return res;
  };
  const paged = async (url, pick) => {
    const out = [];
    while (url) {
      const res = await get(url);
      out.push(...pick(await res.json()));
      url = /<([^>]+)>;\s*rel="next"/.exec(res.headers.get('link') || '')?.[1];
      if (url && new URL(url).origin !== new URL(apiUrl).origin) throw new Error('pagination left the API host');
    }
    return out;
  };
  try {
    const api = `${apiUrl}/repos/${repo}`;
    const shas = base
      ? (await paged(`${api}/compare/${base}...${head}?per_page=100`, (j) => j.commits)).map((c) => c.sha)
      : [head];
    const prs = new Map();
    for (const sha of shas) {
      for (const pr of await paged(`${api}/commits/${sha}/pulls?per_page=100`, (j) => j)) {
        if (prs.has(pr.number)) continue;
        const files = await paged(`${api}/pulls/${pr.number}/files?per_page=100`, (j) => j.map((f) => f.filename));
        prs.set(pr.number, {number: pr.number, title: pr.title, author: pr.user?.login ?? '', url: pr.html_url, files});
      }
    }
    return [...prs.values()];
  } catch {
    return null;
  }
}

const git = (...args) => execFileSync('git', args, {encoding: 'utf8'}).trim();

async function oidcToken(audience) {
  if (!process.env.ACTIONS_ID_TOKEN_REQUEST_URL || !process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN) {
    throw new Error('OIDC not available: the workflow needs permissions id-token: write');
  }
  const url = `${process.env.ACTIONS_ID_TOKEN_REQUEST_URL}&audience=${encodeURIComponent(audience)}`;
  const res = await fetch(url, {headers: {Authorization: `Bearer ${process.env.ACTIONS_ID_TOKEN_REQUEST_TOKEN}`}});
  if (!res.ok) throw new Error(`OIDC token request failed: ${res.status}`);
  const value = (await res.json()).value;
  console.log(`::add-mask::${value}`);
  return value;
}

async function syncLink(link, mode, ctx) {
  const {docsUrl, token, sha} = ctx;
  const call = async (p, init) => {
    const res = await fetch(docsUrl.replace(/\/+$/, '') + p, {...init, headers: {Authorization: `Bearer ${token}`, ...init.headers}});
    return {status: res.status, body: await res.json().catch(() => ({}))};
  };
  const post = (p, body) => call(p, {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});

  const dry = mode === 'check';
  if (!dry && link.lastCommit && !isAncestor(link.lastCommit, sha)) {
    return {problems: [], error: `stale run: ${link.lastCommit} is not an ancestor of ${sha}`};
  }
  const {files, images, problems} = walkFolder('.', link.folder);
  if (problems.length) return {problems};

  if (!dry && images.length) {
    const {status, body} = await post('/admin/api/sync/images/missing', {productId: link.productId, hashes: images.map((i) => i.hash)});
    if (status !== 200) return {problems: [], error: `images/missing failed: ${status} ${body.error ?? ''}`.trim()};
    for (const img of images.filter((i) => body.missing.includes(i.hash))) {
      const up = await call(`/admin/api/sync/images?productId=${encodeURIComponent(link.productId)}`, {method: 'POST', headers: {'Content-Type': img.mime}, body: img.buf});
      if (up.status !== 200) return {problems: [], error: `upload of ${img.path} failed: ${up.status} ${up.body.error ?? ''}`.trim()};
      if (up.body.hash !== img.hash) return {problems: [], error: `upload of ${img.path}: hash mismatch`};
    }
  }

  const prs = dry ? null : await lookupPrs({base: link.lastCommit, head: sha, repo: ctx.repo, apiUrl: ctx.apiUrl, token: ctx.githubToken});
  const source = {
    prs: prs ? filesForPrs(prs, link.folder) : [],
    author: git('log', '-1', '--format=%an', sha),
    message: git('log', '-1', '--format=%s', sha),
  };
  const {status, body} = await post('/admin/api/sync', {
    productId: link.productId,
    dryRun: dry,
    force: ctx.force,
    base: link.lastCommit ?? null,
    commit: sha,
    files,
    images: Object.fromEntries(images.map((i) => [i.path, i.hash])),
    source,
  });
  if (status === 200) return {problems: body.problems ?? [], changed: body.changed, replacedManual: body.replacedManual};
  if (status === 422) return {problems: body.problems ?? []};
  if (status === 409) return {problems: [], error: 'stale run: another sync got there first'};
  return {problems: [], error: `sync failed: ${status} ${body.error ?? ''}`.trim()};
}

export async function main(mode) {
  const docsUrl = process.env.DOCS_URL;
  if (!docsUrl) throw new Error('DOCS_URL repository variable is not set');
  const token = await oidcToken(docsUrl);
  const links = await fetch(docsUrl.replace(/\/+$/, '') + '/admin/api/sync/links', {headers: {Authorization: `Bearer ${token}`}});
  if (!links.ok) {
    const why = (await links.json().catch(() => ({}))).error;
    throw new Error(`could not load links: ${links.status}${why ? ` (${why})` : ''}`);
  }
  const list = (await links.json()).links ?? [];
  if (!list.length) return console.log('No linked products for this repository and branch; nothing to do.');

  const ctx = {
    docsUrl, token, sha: process.env.GITHUB_SHA || git('rev-parse', 'HEAD'),
    repo: process.env.GITHUB_REPOSITORY, apiUrl: process.env.GITHUB_API_URL || 'https://api.github.com',
    githubToken: process.env.GITHUB_TOKEN, force: process.env.DOCS_FORCE === 'true',
  };
  let failed = false;
  let summary = '';
  for (const link of list) {
    let r;
    try {
      r = await syncLink(link, mode, ctx);
    } catch (e) {
      r = {problems: [], error: e.message};
    }
    const bad = r.problems.length > 0 || r.error;
    failed ||= Boolean(bad);
    console.log(`${bad ? 'FAILED' : 'ok'}: ${link.name} (${link.folder})${r.error ? ` - ${r.error}` : ''}`);
    for (const p of r.problems) console.log(`  ${p.path}: ${p.message}`);
    const replaced = r.replacedManual ?? [];
    if (replaced.length) console.log(`  replaced manual edits: ${replaced.join(', ')}`);
    summary += `### ${link.name} (\`${link.folder}\`) - ${bad ? 'failed' : mode === 'check' ? 'check passed' : 'synced'}\n`;
    if (r.error) summary += `${r.error}\n`;
    summary += r.problems.map((p) => `- \`${p.path}\`: ${p.message}`).join('\n') + (r.problems.length ? '\n' : '');
    if (replaced.length) summary += `Replaced manual edits: ${replaced.map((x) => `\`${x}\``).join(', ')}\n`;
    if (r.changed) summary += `Changed pages: ${Array.isArray(r.changed) ? r.changed.length : r.changed}\n`;
  }
  if (process.env.GITHUB_STEP_SUMMARY) fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
  if (failed) process.exitCode = 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  if (mode !== 'check' && mode !== 'sync') {
    console.error('usage: docs-sync.mjs check|sync');
    process.exit(2);
  }
  main(mode).catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
