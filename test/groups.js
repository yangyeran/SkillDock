'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

const scratch = fs.mkdtempSync(path.join(os.tmpdir(), 'skilldock-groups-'));
process.env.SKILLHUB_DB = path.join(scratch, 'hub.db');
const store = require('../lib/store');

try {
  const initial = store.getGroups();
  const renamed = initial.find(group => group.name === '代码校验');
  const removed = initial.find(group => group.name === '视频与媒体');
  store.updateGroup(renamed.id, { name: '文稿复核' });
  store.setMeta('example', { groupId: removed.id });
  store.setMcpMeta('fixture', { groupId: removed.id });
  store.deleteGroup(removed.id);
  store.close();
  const reopened = store.getGroups();
  assert.equal(reopened.length, initial.length - 1);
  assert.equal(reopened.find(group => group.id === renamed.id).name, '文稿复核');
  assert.equal(store.getMeta('example').group_name, '未分组');
  assert.equal(store.getMcpMeta('fixture').group_name, '未分组');
  assert.throws(() => store.deleteGroup(1));
  assert.throws(() => store.updateGroup(1, { name: '失效' }));
  console.log('分组重启持久化及删除后条目归属检查通过');
} finally {
  store.close();
  fs.rmSync(scratch, { recursive: true, force: true });
}
