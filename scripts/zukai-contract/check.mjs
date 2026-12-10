#!/usr/bin/env node
// Checks that the vendored zukai still reads and writes report folders the way step relies on,
// so step reports stay usable in the zukai labs console.
//
//   node scripts/zukai-contract/check.mjs [--accept] [--no-labs] [--node <path>]
//
// Two parts:
//   1. Behaviour, in a throwaway project and ZUKAI_HOME: save step's report templates (the probe
//      template here, and every folder of plugins/step/report-templates/ when it exists), make
//      a report with `report new`, fill its sections, add the step.json step keeps beside
//      report.json, then `report list`, `report check`, `report render`, `labs holds`, and the
//      labs console's /api/reports and /api/report-templates. Then step's own script,
//      plugins/step/scripts/step-report.mjs, makes and finishes one report per step template.
//   2. Contract text: the parts of zukai step is written against (report schemas, the template
//      contract, the CLI help of the report, template, reports-dir, runs-dir and labs commands)
//      compared with the copies in snapshot/. A difference is shown line by line.
//
// Exit codes: 0 all good; 1 behaviour broken or zukai cannot run; 2 behaviour fine but the
// contract text changed: read the differences, adapt step where needed, then run with --accept
// to take the new text as the contract (commit the snapshot/ change with the zukai update).
//
// The zukai CLI needs Node 22.13 or newer. This script runs on older Node and looks for a
// newer one: --node, then ZUKAI_NODE, then the Node running it, then `node` on PATH, then
// nvm-windows (NVM_HOME or %APPDATA%\nvm) and nvm (~/.nvm/versions/node).

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const REPO = resolve(HERE, '../..');
const ZUKAI = join(REPO, 'plugins/zukai');
const CLI = join(ZUKAI, 'skills/draw/scripts/bin/cli.mjs');
const SNAPSHOT = join(HERE, 'snapshot');
const PROBE = join(HERE, 'probe-template');
const STEP_TEMPLATES = join(REPO, 'plugins/step/report-templates');
const STEP_REPORT = join(REPO, 'plugins/step/scripts/step-report.mjs');
const MIN_NODE = [22, 13];

const args = process.argv.slice(2);
const accept = args.includes('--accept');
const withLabs = !args.includes('--no-labs');
const nodeArg = args.includes('--node') ? args[args.indexOf('--node') + 1] : undefined;

let failed = false;
const say = (mark, text) => console.log(`${mark} ${text}`);
const pass = (text) => say('✔', text);
const fail = (text, detail) => {
  failed = true;
  say('✖', text);
  if (detail) console.log(String(detail).trim().split('\n').slice(0, 12).map((l) => `    ${l}`).join('\n'));
};

// ---------------------------------------------------------------- Node for the zukai CLI

function versionOf(bin) {
  const r = spawnSync(bin, ['--version'], { encoding: 'utf8' });
  const m = /^v(\d+)\.(\d+)/.exec(r.stdout ?? '');
  return m ? [Number(m[1]), Number(m[2])] : null;
}
const newEnough = (v) => v && (v[0] > MIN_NODE[0] || (v[0] === MIN_NODE[0] && v[1] >= MIN_NODE[1]));

function nodeCandidates() {
  const exe = process.platform === 'win32' ? 'node.exe' : 'node';
  const list = [nodeArg, process.env.ZUKAI_NODE, process.execPath];
  for (const dir of (process.env.PATH ?? '').split(delimiter)) if (dir) list.push(join(dir, exe));
  const managers = [
    process.env.NVM_HOME,
    process.env.APPDATA && join(process.env.APPDATA, 'nvm'),
    process.env.HOME && join(process.env.HOME, '.nvm/versions/node'),
  ];
  for (const base of managers) {
    if (!base || !existsSync(base)) continue;
    const dirs = readdirSync(base).filter((d) => /^v\d+\./.test(d));
    dirs.sort((a, b) => b.localeCompare(a, undefined, { numeric: true }));
    for (const d of dirs) list.push(join(base, d, exe), join(base, d, 'bin', exe));
  }
  return [...new Set(list.filter((p) => p && existsSync(p)))];
}

function findNode() {
  for (const bin of nodeCandidates()) {
    const v = versionOf(bin);
    if (newEnough(v)) return { bin, version: v.join('.') };
  }
  return null;
}

// ---------------------------------------------------------------- contract text

function lf(text) {
  return text.replace(/\r\n/g, '\n');
}

function helpText(node) {
  const r = spawnSync(node, [CLI, 'help'], { encoding: 'utf8' });
  return lf((r.stdout ?? '') + (r.stderr ?? ''));
}

// The parts of the help step depends on: the usage lines of its commands, and the prose from
// "runs-dir prints" to the end (runs folder, reports folder, report and template commands, exit codes).
function helpParts(help) {
  const usage = help
    .split('\n')
    .filter((l) => /^\s*cli\.mjs (report|template|reports-dir|runs-dir|labs (holds|start|stop|status))\b/.test(l))
    .join('\n');
  const at = help.search(/^runs-dir prints/m);
  const prose = at < 0 ? '(the paragraph "runs-dir prints ..." is gone from cli.mjs help)' : help.slice(at).trim();
  return { usage, prose };
}

function contractFiles(node) {
  const help = helpParts(helpText(node));
  const read = (p) => (existsSync(p) ? lf(readFileSync(p, 'utf8')) : `(missing: ${p})`);
  const schema = join(ZUKAI, 'skills/draw/scripts/src/schema');
  return {
    'report-v1.schema.json': read(join(schema, 'report-v1.schema.json')),
    'report-template-v1.schema.json': read(join(schema, 'report-template-v1.schema.json')),
    'templates.md': read(join(ZUKAI, 'skills/report/references/templates.md')),
    'cli-usage.txt': help.usage + '\n',
    'cli-help.txt': help.prose + '\n',
  };
}

// A short line diff (longest common subsequence), enough to see what moved.
function lineDiff(oldText, newText, max = 24) {
  const a = oldText.split('\n');
  const b = newText.split('\n');
  const n = a.length;
  const m = b.length;
  const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
  const out = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && a[i] === b[j]) { i++; j++; }
    else if (i < n && (j >= m || dp[i + 1][j] >= dp[i][j + 1])) out.push(`- ${a[i++]}`);
    else out.push(`+ ${b[j++]}`);
  }
  return out.length > max ? [...out.slice(0, max), `… ${out.length - max} more changed lines`] : out;
}

function compareContract(node) {
  const current = contractFiles(node);
  const zukaiVersion = JSON.parse(readFileSync(join(ZUKAI, '.claude-plugin/plugin.json'), 'utf8')).version;
  const metaFile = join(SNAPSHOT, 'zukai.json');
  const recorded = existsSync(metaFile) ? JSON.parse(readFileSync(metaFile, 'utf8')).version : null;
  const changed = [];
  for (const [name, text] of Object.entries(current)) {
    const file = join(SNAPSHOT, name);
    const before = existsSync(file) ? lf(readFileSync(file, 'utf8')) : null;
    if (before !== text) changed.push({ name, before, text });
  }
  return { current, changed, zukaiVersion, recorded };
}

function writeSnapshot(current, zukaiVersion) {
  mkdirSync(SNAPSHOT, { recursive: true });
  for (const [name, text] of Object.entries(current)) writeFileSync(join(SNAPSHOT, name), text);
  writeFileSync(join(SNAPSHOT, 'zukai.json'), JSON.stringify({ version: zukaiVersion }, null, 2) + '\n');
}

// ---------------------------------------------------------------- behaviour

function makeCli(node, project, home) {
  return (...cliArgs) => {
    const r = spawnSync(node, [CLI, ...cliArgs], {
      cwd: project,
      encoding: 'utf8',
      env: { ...process.env, ZUKAI_HOME: home, ZUKAI_INDEX: 'off' },
      timeout: 60_000,
    });
    let json;
    try { json = JSON.parse(r.stdout); } catch { json = undefined; }
    return { code: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', json };
  };
}

function templateFolders() {
  const list = [PROBE];
  if (existsSync(STEP_TEMPLATES)) {
    for (const d of readdirSync(STEP_TEMPLATES, { withFileTypes: true })) {
      if (d.isDirectory()) list.push(join(STEP_TEMPLATES, d.name));
    }
  }
  return list;
}

const idOf = (folder) => /^id:\s*(\S+)/m.exec(readFileSync(join(folder, 'template.md'), 'utf8'))?.[1];
const shown = (r) => (r.stderr || r.stdout).trim();

async function labsCheck(z, project, reportName, ids) {
  const port = 40000 + Math.floor(Math.random() * 9000);
  const start = z('labs', 'start', '--root', project, '--port', String(port), '--idle-minutes', '1', '--skip-cloud-check');
  const token = /#t=([^"&\s]+)/.exec(start.json?.url ?? '')?.[1];
  if (start.code !== 0 || !token) return fail('labs start', shown(start));
  try {
    const get = async (path) => {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, { headers: { 'X-Zukai-Token': token } });
      return { status: res.status, body: await res.json().catch(() => undefined) };
    };
    const reports = await get('/api/reports');
    const entry = reports.body?.reports?.find((r) => r.name === reportName);
    if (!entry) fail('labs /api/reports lists the report', JSON.stringify(reports.body).slice(0, 400));
    else if (entry.broken) fail('labs /api/reports lists the report', `listed as broken: ${entry.broken}`);
    else if (!entry.rendered) fail('labs /api/reports sees report.html', JSON.stringify(entry));
    else pass('labs console lists the report, rendered, with step.json beside it');
    const templates = await get('/api/report-templates');
    const text = JSON.stringify(templates.body ?? {});
    const missing = ids.filter((id) => !new RegExp(`"id":"${id}","scope":"user","valid":true`).test(text));
    if (missing.length) fail('labs /api/report-templates shows the templates as valid', `missing or invalid: ${missing.join(', ')}`);
    else pass(`labs console shows ${ids.length} template(s) as valid`);
  } catch (e) {
    fail('labs API', e.message);
  } finally {
    z('labs', 'stop', '--root', project, '--force');
  }
}

// step-report.mjs end to end against the vendored CLI: env, then new + fill + finish for every
// step template, then check and list.
function stepScriptCheck(node, project, home) {
  if (!existsSync(STEP_REPORT)) return say('–', 'step-report.mjs not found: skipped');
  const run = (...a) => {
    const r = spawnSync(process.execPath, [STEP_REPORT, ...a, '--root', project], {
      cwd: project,
      encoding: 'utf8',
      env: { ...process.env, ZUKAI_HOME: home, ZUKAI_INDEX: 'off', ZUKAI_CLI: CLI, ZUKAI_NODE: node, STEP_REPORT_ZUKAI: '' },
      timeout: 180_000,
    });
    let json;
    try { json = JSON.parse(r.stdout); } catch { json = undefined; }
    return { code: r.status, stdout: r.stdout ?? '', stderr: r.stderr ?? '', json };
  };
  const env = run('env');
  if (env.code !== 0 || env.json?.output !== 'zukai') return fail('step-report env finds zukai', shown(env));
  const meta = JSON.stringify({ subject: 'Hủy đơn: contract', repository: 'probe', branch: 'main', commit: '0000000' });
  const made = [];
  for (const folder of templateFolders().filter((f) => f.startsWith(STEP_TEMPLATES))) {
    const id = idOf(folder);
    const [skill, mode] = id.startsWith('step-brainstorming-') ? ['brainstorming', id.slice(19)] : id === 'step-qa' ? ['qa', 'REVIEW'] : ['review', 'BUSINESS'];
    const sources = ['--source', 'src/order-service.cs', ...(made[0] ? ['--source', made[0]] : [])];
    const n = run('new', '--skill', skill, '--mode', mode, '--title', `Contract ${id}`, '--meta', meta, ...sources);
    if (n.code !== 0 || n.json?.template !== id) return fail(`step-report new ${id}`, shown(n));
    const file = join(project, n.json.file);
    const sample = JSON.parse(readFileSync(join(folder, 'sample.json'), 'utf8')).sections;
    const md = readFileSync(file, 'utf8');
    writeFileSync(file, md.replace(/(<!--\s*zukai:section id="([^"]+)"\s*-->)\n/g, (all, marker, sid) => `${marker}\n${sample[sid] ?? 'Không có.'}\n`));
    const fin = run('finish', n.json.report);
    if (fin.code !== 0 || !fin.json?.html) return fail(`step-report finish ${id}`, shown(fin));
    made.push(n.json.report);
  }
  pass(`step-report.mjs: env, new and finish for ${made.length} step template(s)`);
  const chk = run('check', ...made);
  if (chk.code !== 0 || chk.json?.reports?.some((r) => r.status !== 'unchanged')) return fail('step-report check: unchanged right after finish', shown(chk));
  const list = run('list');
  const listed = list.json?.reports?.filter((r) => r.output === 'zukai' && r.skill) ?? [];
  if (list.code !== 0 || !made.every((m) => listed.some((r) => r.report === m))) return fail('step-report list shows every report with its step.json', shown(list));
  pass('step-report.mjs: check (unchanged) and list');
}

async function behaviour(node) {
  const work = mkdtempSync(join(tmpdir(), 'step-zukai-contract-'));
  const project = join(work, 'project');
  const home = join(work, 'zukai-home');
  mkdirSync(join(project, '.git'), { recursive: true });
  mkdirSync(join(project, 'src'), { recursive: true });
  mkdirSync(home, { recursive: true });
  writeFileSync(join(project, 'src/order-service.cs'), 'class OrderService { }\n');
  const z = makeCli(node, project, home);
  try {
    const dir = z('reports-dir', '--root', project);
    if (dir.code !== 0 || dir.json?.reportsDir !== 'reports') return fail('reports-dir defaults to reports/', shown(dir));
    pass('reports-dir defaults to reports/');

    const folders = templateFolders();
    const ids = [];
    for (const folder of folders) {
      const id = idOf(folder);
      const v = z('template', 'validate', folder);
      if (v.code !== 0) { fail(`template validate ${id}`, shown(v)); continue; }
      const s = z('template', 'save', folder, '--scope', 'user', '--root', project);
      if (s.code !== 0 || s.json?.scope !== 'user') { fail(`template save ${id} --scope user`, shown(s)); continue; }
      ids.push(id);
    }
    if (ids.length !== folders.length) return;
    pass(`template validate and save --scope user: ${ids.join(', ')}`);

    const probeId = idOf(PROBE);
    const made = z('report', 'new', '--template', probeId, '--scope', 'user', '--title', 'Step contract probe',
      '--lang', 'vi', '--source', 'src/order-service.cs', '--root', project);
    const name = made.json?.name;
    if (made.code !== 0 || !/^\d{8}_[a-z0-9-]+$/.test(name ?? '')) return fail('report new makes reports/<yyyymmdd>_<slug>/', shown(made));
    const folder = join(project, 'reports', name);
    const record = JSON.parse(readFileSync(join(folder, 'report.json'), 'utf8'));
    const want = ['report', 'title', 'kind', 'template', 'lang', 'runs', 'sources', 'created', 'updated'];
    const lacks = want.filter((k) => !(k in record));
    if (lacks.length || record.template?.id !== probeId || record.template?.scope !== 'user' || !record.sources?.includes('src/order-service.cs')) {
      return fail('report.json holds the template, scope and sources', JSON.stringify(record));
    }
    pass(`report new made reports/${name}/ with report.json (template, scope user, sources)`);

    const md = readFileSync(join(folder, 'report.md'), 'utf8');
    const sections = made.json.sections.map((s) => s.id);
    const markers = [...md.matchAll(/<!--\s*zukai:section id="([^"]+)"\s*-->/g)].map((m) => m[1]);
    if (markers.join(',') !== sections.join(',')) return fail('report.md has one marker per template section, in order', `markers: ${markers}; sections: ${sections}`);
    pass('report.md has one id-only marker per section, in template order');

    const sample = JSON.parse(readFileSync(join(PROBE, 'sample.json'), 'utf8')).sections;
    const filled = md.replace(/(<!--\s*zukai:section id="([^"]+)"\s*-->)\n/g, (all, marker, id) => `${marker}\n${sample[id] ?? 'Không có.'}\n`);
    writeFileSync(join(folder, 'report.md'), filled);
    writeFileSync(join(folder, 'step.json'), JSON.stringify({ skill: 'step:brainstorming', mode: 'TRACE', depth: 'overview' }, null, 2) + '\n');

    const list = z('report', 'list', '--root', project);
    if (list.code !== 0 || !list.json?.reports?.some((r) => r.name === name)) return fail('report list finds the report', shown(list));
    pass('report list finds the report');

    const check = z('report', 'check', folder, '--root', project);
    if (check.code !== 0 || check.json?.blocking !== 0) return fail('report check passes', shown(check));
    pass('report check passes (no blocking finding)');

    const render = z('report', 'render', folder, '--root', project);
    const html = join(folder, 'report.html');
    if (render.code !== 0 || !existsSync(html)) return fail('report render writes report.html', shown(render));
    if (!readFileSync(html, 'utf8').includes('RULE-cancel-before-ship')) return fail('report.html carries the section text', 'the findings table is not in report.html');
    pass('report render writes report.html with the section text');

    const holds = z('labs', 'holds', folder, '--root', project);
    if (holds.code !== 0) return fail('labs holds answers for a report folder', shown(holds));
    pass('labs holds answers for a report folder');

    stepScriptCheck(node, project, home);

    if (withLabs) await labsCheck(z, project, name, ids);
    else say('–', 'labs console not checked (--no-labs)');
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
}

// ---------------------------------------------------------------- main

if (!existsSync(CLI)) {
  fail(`zukai CLI not found: ${CLI}`);
  process.exit(1);
}
const node = findNode();
if (!node) {
  fail(`no Node ${MIN_NODE.join('.')} or newer found for the zukai CLI`, 'install one, or pass --node <path> or set ZUKAI_NODE');
  process.exit(1);
}
console.log(`zukai contract check · Node ${node.version} (${node.bin})\n`);

console.log('Behaviour');
await behaviour(node.bin);

console.log('\nContract text (scripts/zukai-contract/snapshot/)');
const contract = compareContract(node.bin);
if (contract.recorded && contract.recorded !== contract.zukaiVersion) say('·', `zukai ${contract.recorded} → ${contract.zukaiVersion}`);
else say('·', `zukai ${contract.zukaiVersion}`);

if (failed) {
  console.log('\nBehaviour is broken: fix step (or hold back the zukai update) before pushing. The snapshot was not changed.');
  process.exit(1);
}
if (contract.changed.length === 0) {
  pass('unchanged');
  if (accept && contract.recorded !== contract.zukaiVersion) writeSnapshot(contract.current, contract.zukaiVersion);
  process.exit(0);
}
for (const c of contract.changed) {
  if (c.before === null) { say('+', `${c.name}: no snapshot yet`); continue; }
  say('≠', `${c.name}:`);
  console.log(lineDiff(c.before, c.text).map((l) => `    ${l}`).join('\n'));
}
if (accept) {
  writeSnapshot(contract.current, contract.zukaiVersion);
  pass('snapshot updated: commit scripts/zukai-contract/snapshot/ with the change');
  process.exit(0);
}
console.log('\nThe behaviour still works, but zukai changed what step is written against. Read the');
console.log('differences, adapt step where needed, then run: node scripts/zukai-contract/check.mjs --accept');
process.exit(2);
