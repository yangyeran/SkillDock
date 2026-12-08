'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawn } = require('node:child_process');
const { once } = require('node:events');
const { createInterface } = require('node:readline');
const { randomUUID } = require('node:crypto');

async function run() {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-http-'));
  const shared = path.join(home, 'shared');
  const source = path.join(shared, 'writing');
  const entry = path.join(source, 'SKILL.md');
  const content = '---\nname: writing\ndescription: Edit short stories.\n---\n# Writing\n';
  const token = randomUUID();
  let server;
  let closed;
  try {
    fs.mkdirSync(source, { recursive: true });
    fs.writeFileSync(entry, content);
    server = spawn(process.execPath, ['server.js'], {
      cwd: path.resolve(__dirname, '..'), windowsHide: true, stdio: ['ignore', 'pipe', 'inherit'],
      env: { ...process.env, USERPROFILE: home, HOME: home,
        SKILLHUB_USER_SKILLS: path.join(home, 'entry'), SKILLHUB_SHARED_SKILLS: shared,
        SKILLHUB_EXTRA_ROOTS: path.join(home, 'extra'), SKILLHUB_CC_DB: path.join(home, 'missing.db'),
        SKILLHUB_DB: path.join(home, 'data', 'hub.db'), SKILLHUB_HOST: '127.0.0.1',
        SKILLHUB_TOKEN: token, SKILLHUB_PORT: '0' },
    });
    closed = once(server, 'close');
    let base;
    const timer = setTimeout(() => server.kill(), 15000);
    try {
      for await (const line of createInterface({ input: server.stdout })) {
        base = line.match(/http:\/\/127\.0\.0\.1:\d+/)?.[0];
        if (base) break;
      }
    } finally { clearTimeout(timer); }
    assert.ok(base, '服务启动并打印本地地址');
    const headers = { 'X-SkillHub-Token': token, 'Content-Type': 'application/json' };
    async function api(route, body) {
      const response = await fetch(base + route, { headers, method: body ? 'POST' : 'GET',
        body: body && JSON.stringify(body), signal: AbortSignal.timeout(10000) });
      const result = await response.json();
      assert.equal(response.status, 200, JSON.stringify(result));
      return result;
    }
    assert.equal((await fetch(base)).status, 401);
    assert.equal((await fetch(base, { headers })).status, 200);
    assert.equal((await fetch(base + '/data/hub.db', { headers })).status, 404);
    assert.equal((await fetch(base + '/api/overview', { headers: { ...headers, Origin: 'https://example.invalid' } })).status, 403);
    const overview = await api('/api/overview');
    assert.deepEqual(overview.skills.map(skill => skill.name), ['writing']);
    const { group } = await api('/api/groups', { name: 'Editorial' });
    await api('/api/skill/meta', { name: 'writing', groupId: group.id });
    assert.equal((await api('/api/overview')).skills[0].group, 'Editorial');
    const link = path.join(home, '.codex', 'skills', 'writing');
    await api('/api/platform', { platform: 'codex', skill: 'writing', enabled: true });
    assert.equal(fs.realpathSync(link), fs.realpathSync(source));
    const linked = await api('/api/overview');
    assert.equal(linked.skills.length, 1);
    assert.equal(linked.skills[0].platforms.codex, true);
    await api('/api/platform', { platform: 'codex', skill: 'writing', enabled: false });
    assert.equal(fs.existsSync(link), false);
    assert.equal(fs.readFileSync(entry, 'utf8'), content);
    console.log('通过 HTTP 验证页面、索引、分组、平台入口及本机访问限制');
  } finally {
    if (server) { server.kill(); await closed; }
    fs.rmSync(home, { recursive: true, force: true });
  }
}

run().catch(error => { console.error(error); process.exitCode = 1; });
