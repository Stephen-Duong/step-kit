#!/usr/bin/env node
// Saves step:* reports as zukai report folders, so the zukai labs console lists them, and falls
// back to a Markdown file under docs/step/ when zukai cannot run. Every command prints one JSON
// object on stdout. Run from the project root (or pass --root).
//
//   env    [--root P]                      find Node and the zukai CLI, install step's templates
//   new    --skill <brainstorming|qa|review> --mode <MODE> --title <text> --meta <json|@file>
//          [--lang <tag>] [--runs <run,run>] [--source <path>]... [--root P]
//   finish <report-folder|report.md> [--root P]
//          check the outline, run zukai report check and render, record source hashes
//   list   [--skill <name>] [--root P]     step reports, newest first (zukai and docs/step)
//   check  <report>... [--root P]          which source files changed since a report was finished
//
// Exit codes: 0 done; 1 usage or I/O error; 2 the report needs fixing (outline, blocking finding,
// missing source); 3 (env, new) zukai is not usable: the report goes to docs/step/ instead.
// check: 0 every report unchanged, 2 one changed, 1 a report without a record.
// STEP_REPORT_ZUKAI=off forces the docs/step/ fallback; ZUKAI_CLI and ZUKAI_NODE pick the CLI and Node.

import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { basename, delimiter, dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const PLUGIN = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEMPLATES = join(PLUGIN, 'report-templates');
const MIN_NODE = [22, 13];
const SKILLS = ['brainstorming', 'qa', 'review'];
const META_REQUIRED = ['subject', 'repository', 'branch', 'commit'];
const ZUKAI_SOURCES_MAX = 100;

// ---------------------------------------------------------------- arguments and output

function parse(argv) {
  const [cmd, ...rest] = argv;
  const opts = { _: [], source: [] };
  for (let i = 0; i < rest.length; i++) {
    const a = rest[i];
    if (!a.startsWith('--')) { opts._.push(a); continue; }
    const key = a.slice(2);
    const val = rest[i + 1];
    if (val === undefined || val.startsWith('--')) fail(`--${key} needs a value`);
    i++;
    if (key === 'source') opts.source.push(val);
    else opts[key] = val;
  }
  return { cmd, opts };
}

function out(obj, code = 0) {
  process.stdout.write(JSON.stringify(obj, null, 2) + '\n');
  process.exit(code);
}
function fail(message, extra = {}, code = 1) {
  out({ ok: false, error: message, ...extra }, code);
}

const lf = (s) => s.replace(/\r\n/g, '\n');
const slash = (p) => p.split(sep).join('/');
const today = () => new Date().toISOString().slice(0, 10);

// ---------------------------------------------------------------- Node and the zukai CLI

function versionOf(bin) {
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  const m = /^v(\d+)\.(\d+)/.exec(r.stdout ?? '');
  return m ? [Number(m[1]), Number(m[2])] : null;
}
const newEnough = (v) => v && (v[0] > MIN_NODE[0] || (v[0] === MIN_NODE[0] && v[1] >= MIN_NODE[1]));

function findNode() {
  const exe = process.platform === 'win32' ? 'node.exe' : 'node';
  const list = [process.env.ZUKAI_NODE, process.execPath];
  for (const dir of (process.env.PATH ?? '').split(delimiter)) if (dir) list.push(join(dir, exe));
  for (const base of [process.env.NVM_HOME, process.env.APPDATA && join(process.env.APPDATA, 'nvm'), join(homedir(), '.nvm/versions/node')]) {
    if (!base || !existsSync(base)) continue;
    const dirs = readdirSync(base).filter((d) => /^v\d+\./.test(d)).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const d of dirs) list.push(join(base, d, exe), join(base, d, 'bin', exe));
  }
  for (const bin of [...new Set(list.filter((p) => p && existsSync(p)))]) {
    const v = versionOf(bin);
    if (newEnough(v)) return { bin, version: v.join('.') };
  }
  return null;
}

const CLI_REL = 'skills/draw/scripts/bin/cli.mjs';

// The zukai CLI: ZUKAI_CLI; zukai next to step in the same marketplace checkout; zukai in the
// plugin cache next to step's cache folder; any installed zukai plugin; a copied install.
function findCli(root) {
  const tries = [];
  if (process.env.ZUKAI_CLI) tries.push(process.env.ZUKAI_CLI);
  tries.push(join(PLUGIN, '..', 'zukai', CLI_REL));
  const cacheZukai = join(PLUGIN, '..', '..', 'zukai');
  if (existsSync(cacheZukai)) {
    const versions = readdirSync(cacheZukai).sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const v of versions) tries.push(join(cacheZukai, v, CLI_REL));
  }
  try {
    const reg = JSON.parse(readFileSync(join(homedir(), '.claude/plugins/installed_plugins.json'), 'utf8'));
    for (const [key, installs] of Object.entries(reg.plugins ?? {})) {
      if (key.startsWith('zukai@')) for (const i of installs) if (i.installPath) tries.push(join(i.installPath, CLI_REL));
    }
  } catch { /* no registry */ }
  tries.push(join(root, '.claude/skills/zukai/scripts/bin/cli.mjs'), join(homedir(), '.claude/skills/zukai/scripts/bin/cli.mjs'));
  return tries.find((p) => existsSync(p)) ?? null;
}

function zukaiVersionOf(cli) {
  for (let dir = dirname(cli), i = 0; i < 6; i++, dir = dirname(dir)) {
    const f = join(dir, '.claude-plugin/plugin.json');
    if (existsSync(f)) {
      try { return JSON.parse(readFileSync(f, 'utf8')).version ?? null; } catch { return null; }
    }
  }
  return null;
}

function zukai(root) {
  if (process.env.STEP_REPORT_ZUKAI === 'off') return { ok: false, reason: 'STEP_REPORT_ZUKAI=off' };
  const node = findNode();
  const cli = findCli(root);
  if (!node || !cli) {
    return { ok: false, reason: !cli ? 'zukai is not installed (no cli.mjs found)' : `no Node ${MIN_NODE.join('.')} or newer for the zukai CLI` };
  }
  const run = (...args) => {
    const r = spawnSync(node.bin, [cli, ...args, '--root', root], { cwd: root, encoding: 'utf8', timeout: 120_000 });
    let json;
    try { json = JSON.parse(r.stdout); } catch { json = undefined; }
    return { code: r.status, json, text: (r.stderr || r.stdout || '').trim() };
  };
  // template validate takes no --root.
  const bare = (...args) => {
    const r = spawnSync(node.bin, [cli, ...args], { cwd: root, encoding: 'utf8', timeout: 120_000 });
    let json;
    try { json = JSON.parse(r.stdout); } catch { json = undefined; }
    return { code: r.status, json, text: (r.stderr || r.stdout || '').trim() };
  };
  return { ok: true, node, cli, version: zukaiVersionOf(cli), run, bare };
}

// ---------------------------------------------------------------- templates

function readTemplate(id) {
  const file = join(TEMPLATES, id, 'template.md');
  if (!existsSync(file)) return null;
  const text = lf(readFileSync(file, 'utf8'));
  const field = (k) => new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(text)?.[1]?.trim();
  const sections = [];
  const re = /^## (.+)\n<!--\s*zukai:section id="([^"]+)"([^>]*)-->/gm;
  for (let m; (m = re.exec(text));) {
    const guide = /guide="([^"]*)"/.exec(m[3])?.[1] ?? '';
    const embed = /embed="([^"]*)"/.exec(m[3])?.[1];
    sections.push({ id: m[2], name: m[1].trim(), guide, ...(embed ? { embed } : {}) });
  }
  return { id, version: field('version'), kind: field('kind'), sections };
}

const templateIds = () => (existsSync(TEMPLATES) ? readdirSync(TEMPLATES).filter((d) => existsSync(join(TEMPLATES, d, 'template.md'))).sort() : []);

function templateIdFor(skill, mode) {
  return skill === 'brainstorming' ? `step-brainstorming-${String(mode).toLowerCase()}` : `step-${skill}`;
}

// Saves every template of step into zukai's user scope when it is missing there or has
// another version.
function ensureTemplates(z) {
  const list = z.run('template', 'list');
  if (list.code !== 0 || !list.json?.templates) return { ok: false, error: `template list failed: ${list.text.slice(0, 300)}` };
  const results = [];
  for (const id of templateIds()) {
    const local = readTemplate(id);
    const user = list.json.templates.find((t) => t.id === id && t.scope === 'user');
    const project = list.json.templates.find((t) => t.id === id && t.scope === 'project');
    let action = 'kept';
    if (!user || !user.valid || String(user.version) !== String(local.version)) {
      const saved = z.run('template', 'save', join(TEMPLATES, id), '--scope', 'user', ...(user ? ['--replace'] : []));
      if (saved.code !== 0) return { ok: false, error: `template save ${id} failed: ${saved.text.slice(0, 300)}` };
      action = user ? 'updated' : 'saved';
    }
    results.push({ id, version: local.version, action, ...(project ? { projectCopyIgnored: true } : {}) });
  }
  return { ok: true, templates: results };
}

// ---------------------------------------------------------------- outline and sources

const MARKER = /^<!--\s*zukai:section id="([^"]+)"\s*-->\s*$/;

// Section ids in the order of their markers, and the text under each (to the next "## ").
function sectionsOf(md) {
  const lines = lf(md).split('\n');
  const found = [];
  for (let i = 0; i < lines.length; i++) {
    const m = MARKER.exec(lines[i]);
    if (!m) continue;
    const body = [];
    for (let j = i + 1; j < lines.length && !/^## /.test(lines[j]); j++) body.push(lines[j]);
    found.push({ id: m[1], text: body.join('\n').trim() });
  }
  return found;
}

function lintOutline(md, template) {
  const errors = [];
  const found = sectionsOf(md);
  const want = template.sections.map((s) => s.id);
  const got = found.map((s) => s.id);
  if (want.join(',') !== got.join(',')) {
    errors.push({ kind: 'outline', message: `sections must be exactly ${want.join(', ')} in this order; found ${got.join(', ') || 'none'}` });
  }
  for (const s of found) {
    if (!s.text) errors.push({ kind: 'empty-section', section: s.id, message: `section "${s.id}" is empty: write its content, or one line such as "Không có." or "Không mở rộng (overview)."` });
  }
  return errors;
}

const isUrl = (s) => /^[a-z][a-z0-9+.-]*:\/\//i.test(s);
const looksLikeFile = (s) => !isUrl(s) && /[/.]/.test(s);

function invalidPath(p) {
  if (p.includes('\\')) return 'use forward slashes';
  if (isAbsolute(p) || /^[A-Za-z]:/.test(p)) return 'absolute path; give it from the project root';
  if (/[*?{}[\]]/.test(p)) return 'pattern; list the files one by one';
  if (/:\d|#L\d/.test(p)) return 'line number; keep line numbers in the evidence table';
  if (p.endsWith('/') && !p.startsWith('reports/') && !p.startsWith('docs/')) return 'folder; list the files that were used';
  if (p.split('/').includes('..')) return 'leaves the project root';
  return null;
}

function hashFile(abs) {
  let buf = readFileSync(abs);
  if (!buf.includes(0)) buf = Buffer.from(lf(buf.toString('utf8')), 'utf8');
  return createHash('sha256').update(buf).digest('hex');
}

// Hashes the file sources of a report; a source that is a report folder hashes its report.md.
function hashSources(root, sources) {
  const hashes = {};
  const invalid = [];
  const missing = [];
  const other = [];
  for (const s of sources) {
    if (!looksLikeFile(s)) { other.push(s); continue; }
    const why = invalidPath(s);
    if (why) { invalid.push({ source: s, reason: why }); continue; }
    let abs = join(root, s);
    if (existsSync(join(abs, 'report.md'))) abs = join(abs, 'report.md');
    if (!existsSync(abs)) { missing.push(s); continue; }
    hashes[s] = hashFile(abs);
  }
  return { hashes, invalid, missing, other };
}

// ---------------------------------------------------------------- report records

function readJson(file) {
  try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; }
}

function unquote(s) {
  if (s.startsWith('"') && s.endsWith('"') && s.length > 1) { try { return JSON.parse(s); } catch { return s.slice(1, -1); } }
  if (s.startsWith("'") && s.endsWith("'") && s.length > 1) return s.slice(1, -1).replace(/''/g, "'");
  return s;
}

function frontMatter(md) {
  const m = /^---\n([\s\S]*?)\n---\n/.exec(lf(md));
  if (!m) return null;
  const meta = {};
  let key = null;
  for (const line of m[1].split('\n')) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line);
    if (kv) {
      key = kv[1];
      const v = kv[2].trim();
      if (v.startsWith('[') && v.endsWith(']')) meta[key] = v.slice(1, -1).split(',').map((x) => unquote(x.trim())).filter(Boolean);
      else if (v === '') meta[key] = [];
      else meta[key] = unquote(v);
      continue;
    }
    const item = /^\s*-\s+(.*)$/.exec(line);
    if (item && key && Array.isArray(meta[key])) meta[key].push(unquote(item[1].trim()));
  }
  return meta;
}

// Strings that YAML would misread are written as JSON strings, which YAML reads back the same.
const yamlScalar = (v) => {
  if (typeof v === 'object' && v !== null) return JSON.stringify(v);
  const s = String(v);
  return /^$|^\s|\s$|: |\s#|^[-?:,[\]{}#&*!|>'"%@`]/.test(s) ? JSON.stringify(s) : s;
};
const yamlValue = (v) => (Array.isArray(v) ? (v.length ? '\n' + v.map((x) => `  - ${yamlScalar(x)}`).join('\n') : ' []') : ` ${yamlScalar(v)}`);

// A report: a zukai folder (report.json + step.json) or a docs/step Markdown file.
function openReport(root, target) {
  const abs = resolve(root, target);
  if (existsSync(join(abs, 'report.json'))) {
    const record = readJson(join(abs, 'report.json'));
    const step = readJson(join(abs, 'step.json'));
    if (!record || !step) return { error: `${target} is not a step report folder (report.json and step.json are needed)` };
    return {
      kind: 'zukai', dir: abs, md: join(abs, 'report.md'), step, record,
      sources: [...(record.sources ?? []), ...(step.sourcesMore ?? [])],
      save(stepData) { writeFileSync(join(abs, 'step.json'), JSON.stringify(stepData, null, 2) + '\n'); },
    };
  }
  if (/\.md$/i.test(abs) && existsSync(abs)) {
    const meta = frontMatter(readFileSync(abs, 'utf8'));
    if (!meta) return { error: `${target} has no front matter` };
    const record = abs.replace(/\.md$/i, '.sources.json');
    return {
      kind: 'markdown', dir: dirname(abs), md: abs, step: { ...meta, ...(readJson(record) ?? {}) }, sources: meta.sources ?? [],
      save(stepData) { writeFileSync(record, JSON.stringify({ sourceHashes: stepData.sourceHashes, recorded: stepData.recorded }, null, 2) + '\n'); },
    };
  }
  return { error: `report not found: ${target}` };
}

// ---------------------------------------------------------------- commands

function cmdEnv(root) {
  const z = zukai(root);
  if (!z.ok) out({ ok: true, output: 'fallback', reason: z.reason, folder: 'docs/step/' }, 3);
  const dir = z.run('reports-dir');
  if (dir.code !== 0) out({ ok: true, output: 'fallback', reason: `zukai reports-dir: ${dir.text.slice(0, 300)}`, folder: 'docs/step/' }, 3);
  const t = ensureTemplates(z);
  if (!t.ok) out({ ok: true, output: 'fallback', reason: t.error, folder: 'docs/step/' }, 3);
  out({ ok: true, output: 'zukai', node: z.node.version, zukai: z.version, reportsDir: dir.json.reportsDir, templates: t.templates });
}

function readMeta(value) {
  if (!value) fail('--meta is required: a JSON object with at least ' + META_REQUIRED.join(', '));
  const text = value.startsWith('@') ? readFileSync(value.slice(1), 'utf8') : value;
  let meta;
  try { meta = JSON.parse(text); } catch (e) { fail(`--meta is not valid JSON: ${e.message}`); }
  const lacks = META_REQUIRED.filter((k) => meta[k] === undefined || meta[k] === '');
  if (lacks.length) fail(`--meta lacks ${lacks.join(', ')}`);
  return meta;
}

function slugify(s) {
  return s.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/Đ/g, 'D')
    .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60) || 'report';
}

function cmdNew(root, o) {
  if (!SKILLS.includes(o.skill)) fail(`--skill must be one of ${SKILLS.join(', ')}`);
  if (!o.mode) fail('--mode is required');
  if (!o.title) fail('--title is required');
  const mode = o.mode.toUpperCase();
  const id = templateIdFor(o.skill, mode);
  const template = readTemplate(id);
  if (!template) fail(`no step template ${id} (modes of brainstorming: ROOT, DOMAIN, TRACE, CHANGE)`);
  const meta = readMeta(o.meta);
  const sources = [...new Set(o.source)];
  const bad = sources.map((s) => ({ source: s, reason: looksLikeFile(s) ? invalidPath(s) : null })).filter((x) => x.reason);
  if (bad.length) fail('fix these --source values', { invalid: bad }, 2);
  const runs = o.runs ? o.runs.split(',').map((r) => r.trim()).filter(Boolean) : [];
  const lang = o.lang ?? 'vi';
  const stepData = { step: 1, skill: `step:${o.skill}`, mode, template: id, templateVersion: template.version, ...meta, created: new Date().toISOString() };
  const guides = template.sections;

  const z = zukai(root);
  const ready = z.ok ? ensureTemplates(z) : { ok: false, error: z.reason };
  if (ready.ok) {
    const args = ['report', 'new', '--template', id, '--scope', 'user', '--title', o.title, '--lang', lang];
    if (runs.length) args.push('--runs', runs.join(','));
    for (const s of sources.slice(0, ZUKAI_SOURCES_MAX)) args.push('--source', s);
    const made = z.run(...args);
    if (made.code !== 0 || !made.json?.ok) fail('zukai report new failed', { detail: made.text.slice(0, 600) });
    if (sources.length > ZUKAI_SOURCES_MAX) stepData.sourcesMore = sources.slice(ZUKAI_SOURCES_MAX);
    writeFileSync(join(made.json.path, 'step.json'), JSON.stringify(stepData, null, 2) + '\n');
    out({ ok: true, output: 'zukai', report: slash(relative(root, made.json.path)), file: slash(relative(root, made.json.file)), template: id, sections: guides });
  }

  // Fallback: the same outline in a Markdown file under docs/step/<skill>/.
  const folder = join(root, 'docs/step', o.skill);
  mkdirSync(folder, { recursive: true });
  const stem = `${today()}-${mode.toLowerCase()}-${slugify(meta.subject)}`;
  let file = join(folder, `${stem}.md`);
  for (let n = 2; existsSync(file); n++) file = join(folder, `${stem}-${n}.md`);
  const fm = { ...stepData, title: o.title, lang, runs, sources };
  const head = ['---', ...Object.entries(fm).map(([k, v]) => `${k}:${yamlValue(v)}`), '---', ''];
  const body = [`# ${o.title}`, '', ...guides.flatMap((s) => [`## ${s.name}`, `<!-- zukai:section id="${s.id}" -->`, '', ''])];
  writeFileSync(file, head.join('\n') + '\n' + body.join('\n'));
  out({ ok: true, output: 'fallback', reason: ready.error, file: slash(relative(root, file)), template: id, sections: guides }, 3);
}

function cmdFinish(root, target) {
  if (!target) fail('finish needs a report folder or file');
  const r = openReport(root, target);
  if (r.error) fail(r.error);
  const template = readTemplate(r.step.template);
  if (!template) fail(`the report names template ${r.step.template}, which this version of step does not have`);
  const md = readFileSync(r.md, 'utf8');
  const outline = lintOutline(md, template);
  const src = hashSources(root, r.sources);
  const problems = [...outline];
  for (const i of src.invalid) problems.push({ kind: 'invalid-source', source: i.source, message: i.reason });
  for (const m of src.missing) problems.push({ kind: 'missing-source', source: m, message: 'no such file under the project root (mistyped path?)' });
  if (problems.length) out({ ok: false, report: target, problems, hint: r.kind === 'zukai' ? 'fix report.md; a wrong source needs a new report (report.json is never edited by hand)' : 'fix the file and its sources: list, then finish again' }, 2);

  const result = { ok: true, report: target, output: r.kind, sections: template.sections.length, sources: Object.keys(src.hashes).length, otherSources: src.other };
  if (r.kind === 'zukai') {
    const z = zukai(root);
    if (!z.ok) fail(`zukai is not usable now: ${z.reason}`);
    const check = z.run('report', 'check', r.dir);
    if (check.code === 2) out({ ok: false, report: target, problems: check.json?.findings ?? [], hint: 'blocking findings of zukai report check: fix report.md and finish again' }, 2);
    if (check.code !== 0) fail('zukai report check failed', { detail: check.text.slice(0, 600) });
    const render = z.run('report', 'render', r.dir);
    if (render.code !== 0) fail('zukai report render failed', { detail: render.text.slice(0, 600) });
    result.html = slash(relative(root, render.json.html));
    result.warnings = [...(check.json?.findings ?? []), ...(render.json?.warnings ?? [])];
    result.glossary = check.json?.glossary;
  }
  r.save({ ...r.step, sourceHashes: src.hashes, recorded: new Date().toISOString() });
  out(result);
}

function legacyRows(root) {
  const index = join(root, 'docs/step/index.md');
  if (!existsSync(index)) return [];
  const rows = [];
  for (const line of lf(readFileSync(index, 'utf8')).split('\n')) {
    const cells = line.split('|').slice(1, -1).map((c) => c.trim());
    if (cells.length < 6 || cells[0] === 'Date' || /^-+$/.test(cells[0])) continue;
    rows.push({ output: 'legacy', created: cells[0], skill: cells[1], mode: cells[2], subject: cells[3], commit: cells[4], report: cells[5].replace(/^\[.*?\]\((.*)\)$/, '$1').replace(/`/g, '') });
  }
  return rows;
}

function cmdList(root, skill) {
  const entries = [];
  const z = zukai(root);
  if (z.ok) {
    const list = z.run('report', 'list');
    for (const rep of list.json?.reports ?? []) {
      if (!rep.template?.id?.startsWith('step-')) continue;
      const step = readJson(join(rep.path, 'step.json')) ?? {};
      entries.push({ output: 'zukai', report: slash(relative(root, rep.path)), title: rep.title, skill: step.skill, mode: step.mode, subject: step.subject, commit: step.commit, created: rep.created, rendered: rep.rendered, basedOn: step.basedOn ?? [] });
    }
  }
  const folder = join(root, 'docs/step');
  if (existsSync(folder)) {
    for (const s of SKILLS) {
      const dir = join(folder, s);
      if (!existsSync(dir)) continue;
      for (const f of readdirSync(dir).filter((n) => n.endsWith('.md'))) {
        const meta = frontMatter(readFileSync(join(dir, f), 'utf8'));
        if (meta?.template) entries.push({ output: 'fallback', report: `docs/step/${s}/${f}`, title: meta.title, skill: meta.skill, mode: meta.mode, subject: meta.subject, commit: meta.commit, created: meta.created ?? meta.date });
      }
    }
  }
  const seen = new Set(entries.map((e) => e.report));
  for (const row of legacyRows(root)) if (!seen.has(row.report)) entries.push(row);
  const wanted = skill ? entries.filter((e) => String(e.skill ?? '').endsWith(skill)) : entries;
  wanted.sort((a, b) => String(b.created).localeCompare(String(a.created)));
  out({ ok: true, zukai: z.ok, reports: wanted });
}

function cmdCheck(root, targets) {
  if (!targets.length) fail('check needs at least one report');
  const reports = targets.map((t) => {
    const r = openReport(root, t);
    if (r.error) return { report: t, status: 'error', error: r.error };
    const hashes = r.step.sourceHashes;
    if (!hashes) return { report: t, status: 'no-record', hint: 'compare its commit with HEAD on the paths it cites (git diff --stat <commit>..HEAD -- <paths>)' };
    const changed = [];
    const deleted = [];
    for (const [p, h] of Object.entries(hashes)) {
      let abs = join(root, p);
      if (existsSync(join(abs, 'report.md'))) abs = join(abs, 'report.md');
      if (!existsSync(abs)) deleted.push(p);
      else if (hashFile(abs) !== h) changed.push(p);
    }
    const total = Object.keys(hashes).length;
    const res = { report: t, recorded: r.step.recorded, status: changed.length || deleted.length ? 'changed' : 'unchanged', changed, deleted, unchanged: total - changed.length - deleted.length };
    if (total && deleted.length === total) res.hint = 'every file is reported deleted: the root is probably wrong; pass --root';
    return res;
  });
  const code = reports.some((r) => r.status === 'changed') ? 2 : reports.some((r) => r.status !== 'unchanged') ? 1 : 0;
  out({ ok: true, reports }, code);
}

const { cmd, opts } = parse(process.argv.slice(2));
const root = resolve(opts.root ?? process.cwd());
switch (cmd) {
  case 'env': cmdEnv(root); break;
  case 'new': cmdNew(root, opts); break;
  case 'finish': cmdFinish(root, opts._[0]); break;
  case 'list': cmdList(root, opts.skill); break;
  case 'check': cmdCheck(root, opts._); break;
  default: fail(`unknown command: ${cmd ?? '(none)'}`, { usage: 'env | new | finish | list | check (see the head of this file)' });
}
