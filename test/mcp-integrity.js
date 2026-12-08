'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-mcp-test-'));
process.env.USERPROFILE = tmp;
process.env.SKILLHUB_DB = path.join(tmp, 'data', 'hub.db');
process.env.SKILLHUB_CC_DB = path.join(tmp, 'cc-switch.db');
const bridge = require('../lib/mcp-bridge');
const report = require('../lib/usage-report');

function write(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, value);
}

function run() {
  const codex = bridge.TARGETS.codex.file;
  const gemini = bridge.TARGETS.gemini.file;
  const source = bridge.TARGETS.workbuddy.file;
  const definition = { type: 'stdio', command: 'node', args: ['local.js'], env: { 'key.test': 'private fixture' } };
  const settings = {
    theme: 'sample',
    mcpServers: { 'local.test': definition, remote: { url: 'https://example.invalid' } },
  };
  write(source, JSON.stringify(settings));
  const codexBase = '[workspace]\r\nmode = "local"\r\n\r\n  [mcp_servers.other]\r\ncommand = "other"\r\n';
  write(codex, codexBase);
  write(gemini, '{"theme":"test","mcpServers":{"other":{"command":"other"}}}');

  const initial = bridge.discover();
  assert.equal(initial.servers.length, 3);
  assert.ok(!JSON.stringify(initial).includes('private fixture'));

  assert.equal(bridge.sync('local.test', 'codex', { source: 'workbuddy', dryRun: true }).action, 'would-sync');
  assert.equal(fs.readFileSync(codex, 'utf8'), codexBase);
  assert.equal(bridge.sync('local.test', 'codex', { source: 'workbuddy' }).action, 'synced');
  assert.equal(bridge.sync('local.test', 'codex').action, 'already-present');
  const beforeRemove = fs.readFileSync(codex, 'utf8');
  assert.ok(beforeRemove.startsWith(codexBase));
  assert.ok(beforeRemove.includes('[mcp_servers."local.test".env]'));
  assert.throws(() => bridge.sync('remote', 'codex', { source: 'workbuddy' }), /stdio/);
  assert.equal(fs.readFileSync(codex, 'utf8'), beforeRemove);

  const neighbour = '   [ui]\r\nname = "unchanged"\r\n';
  fs.appendFileSync(codex, neighbour);
  assert.equal(bridge.unsync('local.test', 'codex').action, 'removed');
  assert.ok(fs.readFileSync(codex, 'utf8').endsWith(neighbour));
  assert.equal(bridge.unsync('local.test', 'codex').action, 'already-absent');

  assert.throws(() => bridge.sync('local.test', 'gemini', { source: 'claude' }), /来源平台/);
  assert.equal(bridge.sync('local.test', 'gemini', { source: 'workbuddy' }).action, 'synced');
  assert.deepEqual(JSON.parse(fs.readFileSync(gemini, 'utf8')).mcpServers['local.test'], definition);
  assert.equal(bridge.unsync('local.test', 'gemini').action, 'removed');
  assert.deepEqual(JSON.parse(fs.readFileSync(gemini, 'utf8')), { theme: 'test', mcpServers: { other: {command: 'other'} } });

  const invalid = '{"theme":';
  write(gemini, invalid);
  assert.throws(() => bridge.sync('local.test', 'gemini', { source: 'workbuddy' }), /JSON/);
  assert.equal(fs.readFileSync(gemini, 'utf8'), invalid);
  assert.ok(bridge.discover().files.find(f => f.platform === 'gemini').error);
  assert.equal(fs.readdirSync(path.join(tmp, 'data', 'mcp-backups', 'codex')).length, 2);
  assert.equal(fs.readdirSync(path.join(tmp, 'data', 'mcp-backups', 'gemini')).length, 2);

  const trace = { type: 'span_end', span: { name: 'Skill', toolInput: { skill: 'demo', args: 'private question' }, status: 'ok', traceId: 'fixture' } };
  write(path.join(tmp, '.workbuddy', 'traces', 'session', 'example.jsonl'), 'null\n{\n' + JSON.stringify(trace));
  const result = report.appendUsageReport([{ name: 'demo' }, { name: 'constructor' }]);
  assert.equal(result.used, 1);
  assert.equal(result.stats.errors, 1);
  assert.equal(path.dirname(result.file), path.join(tmp, 'data', 'reports').replace(/\\/g, '/'));
  assert.ok(!fs.readFileSync(result.file, 'utf8').includes('private question'));
  const { DatabaseSync } = require('node:sqlite');
  const logs = new DatabaseSync(process.env.SKILLHUB_CC_DB);
  logs.exec("CREATE TABLE proxy_request_logs (app_type TEXT, created_at INTEGER); INSERT INTO proxy_request_logs VALUES ('gemini',1700000000),('workbuddy',NULL)");
  logs.close();
  const usage = require('../lib/platform-usage').collectPlatformUsage();
  assert.equal(usage.platforms.gemini.requests, 1);
  assert.equal(usage.platforms.gemini.hasSkillDetail, false);
  assert.equal(usage.platforms.workbuddy.lastAt, '');
  assert.equal(usage.platforms.workbuddy.skillCalls, 1);
  console.log('MCP discovery, JSON/TOML sync, removal, backups and usage report fixtures passed.');
}

try { run(); }
finally { fs.rmSync(tmp, { recursive: true, force: true }); }
