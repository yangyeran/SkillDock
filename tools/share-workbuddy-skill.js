'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { createHash } = require('node:crypto');
const config = require('../lib/config');
const { scanSkills } = require('../lib/scanner');
const store = require('../lib/store');

const ids = process.argv.slice(2);
if (!ids.length || ids.some(id => !/^skill:[a-f0-9]{64}$/.test(id)) || new Set(ids).size !== ids.length) {
  throw new Error('请从 /api/overview 复制要共享的来源 ID，每个 ID 只传一次');
}
const scanned = new Map(scanSkills().skills.map(skill => [skill.id, skill]));
const entries = ids.map(id => {
  const skill = scanned.get(id);
  if (!skill) throw new Error('索引中找不到该来源：' + id);
  const file = path.join(skill.realPath, 'SKILL.md');
  const stat = fs.lstatSync(file);
  if (!stat.isFile() || stat.size < 1 || stat.size > 128 * 1024) {
    throw new Error('共享文件必须是 1 至 131072 字节的 SKILL.md 普通文件');
  }
  const doc = fs.readFileSync(file);
  const group = store.getMeta(id)?.group_name || '未分组';
  return { doc, summary: {
    id, name: skill.name, description: skill.description, group,
    bytes: doc.length, sha256: createHash('sha256').update(doc).digest('hex'),
  } };
});
store.close();

const shareRoot = path.join(path.dirname(config.ownDb), 'workbuddy-shares');
fs.mkdirSync(shareRoot, { recursive: true });
const directory = fs.mkdtempSync(path.join(shareRoot, 'export-'));
for (const { doc, summary } of entries) {
  fs.writeFileSync(path.join(directory, summary.id.slice('skill:'.length) + '.md'), doc, { flag: 'wx' });
}
const manifest = path.join(directory, 'manifest.json');
fs.writeFileSync(manifest, JSON.stringify({ skills: entries.map(entry => entry.summary) }, null, 2) + '\n', { flag: 'wx' });
console.log(manifest);
