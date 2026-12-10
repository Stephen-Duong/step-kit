#!/usr/bin/env node
// Records and checks the source files a step:brainstorming report was built from.
//
//   node sources.mjs record <report> [--root <dir>]
//   node sources.mjs check <report>... [--root <dir>]
//
// The list comes from the report's `sources:` field (front matter of a Markdown
// report, the step-meta comment of an HTML report). `record` writes
// <report-without-extension>.sources.json with a SHA-256 of every listed file;
// `check` compares that record with the files as they are now. Both print one
// JSON object on stdout and never touch any other file.
//
// Exit codes. record: 0 written, 1 nothing written (see `error`, `invalid`,
// `missing`). check: 0 every report unchanged, 2 at least one report has a
// changed or deleted file, 1 otherwise when a report has no record or cannot
// be read. Always read each report's `status`.

import { createHash } from 'node:crypto';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';

const USAGE = 'usage: sources.mjs record <report> [--root <dir>] | check <report>... [--root <dir>]';

function out(obj, code) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
  process.exit(code);
}

function parseArgs(argv) {
  const [cmd, ...rest] = argv;
  const files = [];
  let root = null;
  for (let i = 0; i < rest.length; i++) {
    if (rest[i] === '--root') {
      root = rest[++i];
      if (!root) out({ error: '--root needs a folder', hint: USAGE }, 1);
    } else files.push(rest[i]);
  }
  return { cmd, files, root };
}

// Project root: --root, else the nearest folder at or above the report that
// holds .git, else the working directory.
function findRoot(reportPath, rootArg) {
  if (rootArg) return resolve(rootArg);
  let dir = dirname(resolve(reportPath));
  for (;;) {
    if (existsSync(join(dir, '.git'))) return dir;
    const up = dirname(dir);
    if (up === dir) return process.cwd();
    dir = up;
  }
}

function unquote(s) {
  s = s.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) return s.slice(1, -1);
  return s;
}

// Reads `sources` from YAML front matter (inline [a, b] or a block list of
// "- a" lines) or from an HTML report's <!-- step-meta {...} --> comment.
function readSources(text) {
  if (/^﻿?---\r?\n/.test(text)) {
    const end = text.indexOf('\n---', 3);
    if (end < 0) return { error: 'front matter is not closed with ---' };
    const lines = text.slice(text.indexOf('\n') + 1, end).split(/\r?\n/);
    const i = lines.findIndex((l) => /^sources\s*:/.test(l));
    if (i < 0) return { error: 'the front matter has no sources: field' };
    const inline = lines[i].replace(/^sources\s*:\s*/, '').trim();
    if (inline.startsWith('[')) {
      if (!inline.endsWith(']')) return { error: 'write sources: as [a, b] on one line, or as a block list' };
      const body = inline.slice(1, -1).trim();
      return { list: body ? body.split(',').map(unquote).filter(Boolean) : [] };
    }
    if (inline) return { list: [unquote(inline)] };
    const list = [];
    for (let j = i + 1; j < lines.length; j++) {
      const m = /^\s*-\s+(.*)$/.exec(lines[j]);
      if (m) list.push(unquote(m[1]));
      else if (lines[j].trim() === '') continue;
      else break;
    }
    return { list };
  }
  const m = /<!--\s*step-meta\s+([\s\S]*?)-->/.exec(text);
  if (!m) return { error: 'no front matter and no <!-- step-meta {...} --> comment' };
  let meta;
  try {
    meta = JSON.parse(m[1]);
  } catch (e) {
    return { error: `step-meta is not valid JSON: ${e.message}` };
  }
  if (!Array.isArray(meta.sources)) return { error: 'step-meta has no sources array' };
  return { list: meta.sources.map(String) };
}

// An entry is a project-relative file path with forward slashes and nothing else.
function invalidReason(p) {
  if (!p) return 'empty entry';
  if (p.includes('\\')) return 'use forward slashes';
  if (isAbsolute(p) || /^[A-Za-z]:/.test(p)) return 'absolute path; give it from the project root';
  if (/[*?{}[\]]/.test(p)) return 'pattern; list the files one by one';
  if (/:\d|#L\d/.test(p)) return 'line number; keep line numbers in the evidence table';
  if (/\s[-(]/.test(p)) return 'remark after the path';
  if (p.endsWith('/')) return 'folder; list the files that were used';
  if (p.split('/').includes('..')) return 'leaves the project root';
  return null;
}

function hashFile(abs) {
  let buf = readFileSync(abs);
  if (!buf.includes(0)) buf = Buffer.from(buf.toString('utf8').replace(/\r\n/g, '\n'), 'utf8');
  return createHash('sha256').update(buf).digest('hex');
}

function recordPath(report) {
  return resolve(report).replace(/\.(md|html?)$/i, '') + '.sources.json';
}

function rel(root, abs) {
  return relative(root, abs).split(sep).join('/');
}

function record(report, rootArg) {
  if (!existsSync(report)) out({ error: `report not found: ${report}` }, 1);
  const root = findRoot(report, rootArg);
  const read = readSources(readFileSync(report, 'utf8'));
  if (read.error) out({ report, error: read.error, hint: 'add sources: with the files the findings came from, then record again' }, 1);
  const list = [...new Set(read.list)];
  if (list.length === 0) out({ report, error: 'sources: is empty', hint: 'list the files the findings came from' }, 1);
  const invalid = list.map((p) => ({ path: p, reason: invalidReason(p) })).filter((x) => x.reason);
  const missing = list.filter((p) => !invalidReason(p) && !existsSync(join(root, p)));
  if (invalid.length || missing.length) {
    out({
      report,
      root,
      error: 'nothing recorded',
      invalid,
      missing,
      hint: missing.length
        ? 'a missing file is usually a mistyped path or the wrong root: fix sources: (or pass --root) and record again'
        : 'fix the listed entries in sources: and record again',
    }, 1);
  }
  const files = {};
  for (const p of list) files[p] = hashFile(join(root, p));
  const target = recordPath(report);
  const data = {
    version: 1,
    report: rel(root, resolve(report)),
    recorded: new Date().toISOString(),
    files,
  };
  writeFileSync(target, JSON.stringify(data, null, 2) + '\n');
  out({ report, root, record: rel(root, target), files: list.length }, 0);
}

function checkOne(report, rootArg) {
  const target = recordPath(report);
  if (!existsSync(target)) return { report, status: 'no-record', hint: 'compare with git diff on the paths it cites, as storage.md says' };
  let data;
  try {
    data = JSON.parse(readFileSync(target, 'utf8'));
  } catch (e) {
    return { report, status: 'error', error: `cannot read ${target}: ${e.message}` };
  }
  const root = findRoot(report, rootArg);
  const changed = [];
  const deleted = [];
  let unchanged = 0;
  for (const [p, hash] of Object.entries(data.files || {})) {
    const abs = join(root, p);
    if (!existsSync(abs)) deleted.push(p);
    else if (hashFile(abs) !== hash) changed.push(p);
    else unchanged++;
  }
  const total = Object.keys(data.files || {}).length;
  const result = { report, recorded: data.recorded, status: changed.length || deleted.length ? 'changed' : 'unchanged', changed, deleted, unchanged };
  if (total > 0 && deleted.length === total) {
    result.hint = 'every file is reported deleted: the root is probably wrong; check one path exists and pass --root';
  }
  return result;
}

const { cmd, files, root } = parseArgs(process.argv.slice(2));
if (cmd === 'record') {
  if (files.length !== 1) out({ error: 'record takes exactly one report', hint: USAGE }, 1);
  record(files[0], root);
} else if (cmd === 'check') {
  if (files.length === 0) out({ error: 'check needs at least one report', hint: USAGE }, 1);
  const reports = files.map((f) => checkOne(f, root));
  const code = reports.some((r) => r.status === 'changed') ? 2 : reports.some((r) => r.status !== 'unchanged') ? 1 : 0;
  out({ reports }, code);
} else {
  out({ error: `unknown command: ${cmd ?? '(none)'}`, hint: USAGE }, 1);
}
