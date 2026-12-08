'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { spawnSync } = require('node:child_process');

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-workbuddy-'));
try {
  const id = 'skill:' + 'a'.repeat(64);
  const doc = '# Example\nBody returned on demand.\n';
  const manifest = path.join(dir, 'manifest.json');
  const documentPath = path.join(dir, id.slice(6) + '.md');
  fs.writeFileSync(manifest, JSON.stringify({ skills: [{
    id, name: 'example', description: 'Write an example.', group: 'Examples',
    bytes: Buffer.byteLength(doc), sha256: createHash('sha256').update(doc).digest('hex'),
  }] }));
  fs.writeFileSync(documentPath, doc);
  const args = [path.join(__dirname, '../tools/workbuddy-mcp.js'), manifest];
  function rpc(requests) {
    const input = requests.map(request => JSON.stringify({ jsonrpc: '2.0', ...request })).join('\n') + '\n';
    const child = spawnSync(process.execPath, args, { encoding: 'utf8', input, timeout: 10000 });
    assert.equal(child.status, 0, child.stderr);
    return child.stdout.trimEnd().split('\n').map(line => JSON.parse(line));
  }
  const read = { id: 5, method: 'tools/call', params: { name: 'read_shared_skill', arguments: { id } } };
  const list = { id: 3, method: 'tools/call', params: { name: 'list_shared_skills' } };
  const [hello, advertised, index, denied, body] = rpc([
    { id: 1, method: 'initialize', params: { protocolVersion: '2025-11-25' } },
    { method: 'notifications/initialized' },
    { id: 2, method: 'tools/list' }, list,
    { id: 4, method: 'tools/call', params: { name: 'read_shared_skill', arguments: { id: '../example.md' } } },
    read,
  ]);
  assert.equal(hello.result.protocolVersion, '2025-11-25');
  assert.deepEqual(advertised.result.tools.map(tool => tool.name), ['list_shared_skills', 'read_shared_skill']);
  const indexText = index.result.content[0].text;
  assert.equal(JSON.parse(indexText)[0].id, id);
  assert.ok(!indexText.includes('Body returned'));
  assert.equal(denied.result.isError, true);
  assert.equal(body.result.content[0].text, doc);
  fs.writeFileSync(documentPath, doc.replace('Body', 'Edit'));
  assert.equal(rpc([read])[0].result.isError, true);
  fs.unlinkSync(documentPath);
  assert.equal(rpc([list])[0].result.content[0].text, indexText);
  const calls = fs.readFileSync(path.join(dir, 'calls.jsonl'), 'utf8').trim().split('\n').map(line => JSON.parse(line));
  assert.deepEqual(calls.map(call => call.operation), ['list_shared_skills', 'read_shared_skill', 'list_shared_skills']);
} finally {
  fs.rmSync(dir, { recursive: true, force: true });
}
