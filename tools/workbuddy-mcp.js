'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { createInterface } = require('node:readline');
const { version } = require('../package.json');

const sharePath = process.argv[2];
if (!sharePath || !path.isAbsolute(sharePath)) throw new Error('请指定共享清单的绝对路径');
const share = JSON.parse(fs.readFileSync(sharePath, 'utf8'));
const entries = new Map();
for (const item of share.skills) {
  const { id, name, description, group, bytes, sha256 } = item;
  if (!/^skill:[a-f0-9]{64}$/.test(id) || entries.has(id) || typeof name !== 'string' ||
      typeof description !== 'string' || typeof group !== 'string' ||
      !Number.isInteger(bytes) || bytes < 1 || bytes > 128 * 1024 || !/^[a-f0-9]{64}$/.test(sha256)) {
    throw new Error('共享清单包含无效或重复的 Skill');
  }
  entries.set(id, { id, name, description, group, bytes, sha256 });
}

const directory = path.dirname(sharePath);
const annotations = { readOnlyHint: true, openWorldHint: false };
const tools = [
  {
    name: 'list_shared_skills',
    description: 'List SkillDock entries explicitly shared with WorkBuddy. Returns summaries and exact source IDs. Call this before requesting a full document.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
    annotations,
  },
  {
    name: 'read_shared_skill',
    description: 'Read one shared SKILL.md snapshot using an exact ID from list_shared_skills. Call only if the conversation needs that Skill. Returns Markdown text.',
    inputSchema: { type: 'object', properties: { id: { type: 'string' } }, required: ['id'], additionalProperties: false },
    annotations,
  },
];

function audit(operation, id) {
  fs.appendFileSync(path.join(directory, 'calls.jsonl'),
    JSON.stringify({ at: new Date().toISOString(), operation, ...(id ? { id } : {}) }) + '\n');
}

function callTool({ name, arguments: args = {} }) {
  if (name === 'list_shared_skills') {
    const summaries = Array.from(entries.values(), ({ id, name, description, group, bytes }) => ({ id, name, description, group, bytes }));
    audit(name);
    return { content: [{ type: 'text', text: JSON.stringify(summaries) }] };
  }
  if (name === 'read_shared_skill') {
    const item = entries.get(args?.id);
    if (!item) return { isError: true, content: [{ type: 'text', text: '该来源未共享。请先读取共享索引。' }] };
    const docFile = path.join(directory, item.id.slice('skill:'.length) + '.md');
    try {
      const stat = fs.lstatSync(docFile);
      if (!stat.isFile() || stat.size !== item.bytes) throw new Error();
      const doc = fs.readFileSync(docFile);
      if (createHash('sha256').update(doc).digest('hex') !== item.sha256) throw new Error();
      audit(name, item.id);
      return { content: [{ type: 'text', text: doc.toString('utf8') }] };
    } catch {
      return { isError: true, content: [{ type: 'text', text: '共享快照不可用或已变化，请重新导出。' }] };
    }
  }
  throw Object.assign(new Error('未知工具'), { rpcCode: -32602 });
}

const versions = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const handlers = new Map([
  ['initialize', params => ({
    protocolVersion: versions.includes(params?.protocolVersion) ? params.protocolVersion : versions[0],
    capabilities: { tools: {} },
    serverInfo: { name: 'skilldock', version },
  })],
  ['ping', () => ({})],
  ['tools/list', () => ({ tools })],
  ['tools/call', callTool],
]);
const input = createInterface({ input: process.stdin, crlfDelay: Infinity });
function send(response) { process.stdout.write(JSON.stringify({ jsonrpc: '2.0', ...response }) + '\n'); }

input.on('line', line => {
  let request;
  try { request = JSON.parse(line); }
  catch { send({ id: null, error: { code: -32700, message: 'Parse error' } }); return; }
  if (request?.jsonrpc !== '2.0' || typeof request.method !== 'string') {
    send({ id: null, error: { code: -32600, message: 'Invalid request' } });
    return;
  }
  if (!Object.hasOwn(request, 'id')) return;
  const handler = handlers.get(request.method);
  if (!handler) {
    send({ id: request.id, error: { code: -32601, message: 'Method not found' } });
    return;
  }
  try { send({ id: request.id, result: handler(request.params) }); }
  catch (error) {
    send({ id: request.id, error: { code: error.rpcCode ?? -32603, message: 'Tool request failed' } });
  }
});
