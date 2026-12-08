'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');
const { test } = require('node:test');

function environment(home) {
  return {
    USERPROFILE: home, HOME: home, SKILLHUB_DB: path.join(home, 'data', 'hub.db'),
    SKILLHUB_SHARED_SKILLS: path.join(home, 'shared'), SKILLHUB_USER_SKILLS: path.join(home, 'entries'),
    SKILLHUB_CC_DB: path.join(home, 'missing.db'), SKILLHUB_EXTRA_ROOTS: path.join(home, 'extras'),
  };
}

test('索引、真实平台入口、更新预演与更新失败回滚', async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-skills-'));
  Object.assign(process.env, environment(home));
  const config = require('../lib/config');
  const { scanSkills, parseFrontmatter } = require('../lib/scanner');
  assert.equal(parseFrontmatter('---\r\nname: example\r\ndescription: Last field\r\n---\r\n').description, 'Last field');
  const { toggle } = require('../lib/platforms');
  const { applyUpdate } = require('../lib/updater');
  const store = require('../lib/store');
  t.after(() => { store.close(); fs.rmSync(home, { recursive: true, force: true }); });

  const dir = path.join(config.sharedSkillsDir, 'installed');
  fs.mkdirSync(dir, { recursive: true });
  const doc = '---\nname: example\ndescription: >\n  first\n  second\n---\nlocal body\n';
  fs.writeFileSync(path.join(dir, 'SKILL.md'), doc);
  const versionFile = path.join(dir, 'version.json');
  const version = { upstream_repo: 'fixture/repo', branch: 'testing' };
  fs.writeFileSync(versionFile, JSON.stringify(version));
  assert.equal(scanSkills().skills[0].description, 'first second');
  await assert.rejects(applyUpdate('example'), /upstream_path/);
  version.upstream_path = 'skills/example';
  fs.writeFileSync(versionFile, JSON.stringify(version));

  toggle('codex', 'installed', true, { sourceDir: dir });
  let scan = scanSkills();
  assert.equal(scan.skills.length, 1);
  assert.equal(scan.skills[0].platformStatus.codex.state, 'link');
  toggle('codex', 'installed', false, { sourceDir: dir });
  assert.equal(scanSkills().skills[0].platformStatus.codex.state, 'absent');
  const other = path.join(config.platformDirs.claude, 'other');
  fs.mkdirSync(other, { recursive: true });
  fs.writeFileSync(path.join(other, 'SKILL.md'), '---\nname: example\n---\n');
  scan = scanSkills();
  assert.equal(scan.skills.length, 2);
  assert.ok(scan.skills.every(s => s.duplicateName));
  assert.equal(scan.skills.find(s => s.dirName === 'other').platformStatus.claude.enabled, true);
  await assert.rejects(applyUpdate('example'), /同名/);
  fs.unlinkSync(path.join(other, 'SKILL.md'));

  const docBytes = Buffer.from('---\nname: upstream\n---\nnew body\n');
  const binary = Buffer.from([0, 128, 255]);
  let fail = true;
  t.mock.method(globalThis, 'fetch', async url => {
    const u = new URL(url);
    let value;
    if (u.pathname.endsWith('/commits')) {
      assert.equal(u.searchParams.get('sha'), 'testing');
      value = [{ sha: 'new', commit: { committer: {}, message: 'update' } }];
    } else if (u.pathname.endsWith('/trees/new')) {
      value = { tree: [ ['SKILL.md', docBytes, 'doc'], ['icon.bin', binary, 'bin'] ].map(([name, bytes, sha]) => ({
        path: 'skills/example/' + name, sha, mode: '100644', type: 'blob', size: bytes.length,
      })) };
    } else if (u.pathname.endsWith('/blobs/doc')) value = { encoding: 'base64', content: docBytes.toString('base64') };
    else if (u.pathname.endsWith('/blobs/bin')) {
      if (fail) throw Error('offline');
      value = { encoding: 'base64', content: binary.toString('base64') };
    } else throw Error('Unexpected API');
    return { ok: true, json: async () => value };
  });
  assert.equal((await applyUpdate('example', { dryRun: true })).files.length, 2);
  assert.deepEqual(store.getUpdateHistory('example', 30), []);
  await assert.rejects(applyUpdate('example'), /offline/);
  assert.equal(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'), doc);
  fail = false;
  const plan = await applyUpdate('example');
  assert.deepEqual(fs.readFileSync(path.join(dir, 'icon.bin')), binary);
  assert.equal(fs.readFileSync(path.join(plan.backupDir, 'SKILL.md'), 'utf8'), doc);
  assert.equal(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'), doc.replace('local body', 'new body'));
  assert.equal(JSON.parse(fs.readFileSync(versionFile)).last_commit_sha, 'new');
});

test('本机服务访问边界和合法分组写入', { timeout: 15_000 }, async t => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-http-'));
  const proc = spawn(process.execPath, [path.join(__dirname, '../server.js')], {
    env: { ...process.env, ...environment(home), SKILLHUB_PORT: '0', SKILLHUB_HOST: '127.0.0.1', SKILLHUB_TOKEN: 'test-only' },
    stdio: ['ignore', 'pipe', 'inherit'], windowsHide: true,
  });
  const exited = once(proc, 'exit');
  t.after(async () => { proc.kill(); await exited; fs.rmSync(home, { recursive: true, force: true }); });
  const lines = createInterface({ input: proc.stdout });
  const ready = once(lines, 'line');
  const [line] = await Promise.race([ready, exited.then(() => { throw Error('服务提前退出'); })]);
  const base = line.match(/http:\/\/127\.0\.0\.1:\d+/)[0];
  const headers = { 'x-skillhub-token': 'test-only' };
  assert.equal((await fetch(base)).status, 401);
  assert.equal((await fetch(base, { headers })).status, 200);
  assert.equal((await fetch(base + '/data/hub.db', { headers })).status, 404);
  assert.equal((await fetch(base + '/api/overview', { headers: { ...headers, origin: 'https://example.com' } })).status, 403);
  const opts = { method: 'POST', headers: { ...headers, origin: base, 'content-type': 'application/json' } };
  assert.equal((await fetch(base + '/api/groups', { ...opts, body: '{' })).status, 400);
  assert.equal((await fetch(base + '/api/groups', { ...opts, body: JSON.stringify({ name: 'test-group' }) })).status, 200);
});
