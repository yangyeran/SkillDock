'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');

let db = null;

function open() {
  if (db) return db;
  fs.mkdirSync(path.dirname(config.ownDb), { recursive: true });
  db = new DatabaseSync(config.ownDb);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS groups (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL UNIQUE,
      color TEXT NOT NULL DEFAULT '#378ADD',
      sort_order INTEGER NOT NULL DEFAULT 0,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS skill_meta (
      skill_name TEXT PRIMARY KEY,
      group_id INTEGER,
      tags TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      pinned INTEGER NOT NULL DEFAULT 0,
      hidden INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE SET NULL
    );
    CREATE TABLE IF NOT EXISTS update_history (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      skill_name TEXT NOT NULL,
      from_commit TEXT NOT NULL DEFAULT '',
      to_commit TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL,
      detail TEXT NOT NULL DEFAULT '',
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS platform_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      skill_name TEXT NOT NULL,
      platform TEXT NOT NULL,
      action TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS translations (
      source_hash TEXT PRIMARY KEY,
      source_text TEXT NOT NULL,
      translated_text TEXT NOT NULL,
      engine TEXT NOT NULL,
      created_at INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS mcp_meta (
      server_id TEXT PRIMARY KEY,
      group_id INTEGER,
      tags TEXT NOT NULL DEFAULT '',
      note TEXT NOT NULL DEFAULT '',
      pinned INTEGER NOT NULL DEFAULT 0,
      updated_at INTEGER NOT NULL,
      FOREIGN KEY (group_id) REFERENCES groups(id) ON DELETE SET NULL
    );
    CREATE INDEX IF NOT EXISTS idx_skill_meta_group ON skill_meta(group_id);
    CREATE INDEX IF NOT EXISTS idx_update_history_skill ON update_history(skill_name);
  `);
  seedGroups();
  return db;
}

function seedGroups() {
  if (db.prepare('SELECT 1 FROM groups LIMIT 1').get()) return;
  const defaults = [
    { name: '未分组', color: '#888780', sort_order: 0 },
    { name: '代码校验', color: '#1D9E75', sort_order: 1 },
    { name: '逆向工程', color: '#A32D2D', sort_order: 2 },
    { name: '视频与媒体', color: '#7F77DD', sort_order: 3 },
    { name: '文档与办公', color: '#BA7517', sort_order: 4 },
    { name: '安全测试', color: '#D4537E', sort_order: 5 },
  ];
  const insert = db.prepare('INSERT OR IGNORE INTO groups (name, color, sort_order, created_at) VALUES (?, ?, ?, ?)');
  const now = Date.now();
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('SELECT 1 FROM groups LIMIT 1').get()) {
      for (const g of defaults) insert.run(g.name, g.color, g.sort_order, now);
    }
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

function close() {
  if (db) { db.close(); db = null; }
}

function getGroups() {
  open();
  return db.prepare('SELECT id, name, color, sort_order FROM groups ORDER BY sort_order, id').all();
}

function createGroup(name, color = '#378ADD') {
  open();
  if (!name || !String(name).trim()) throw new Error('分组名不能为空');
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), -1) AS m FROM groups').get().m;
  db.prepare('INSERT INTO groups (name, color, sort_order, created_at) VALUES (?, ?, ?, ?)')
    .run(String(name).trim(), color, maxOrder + 1, Date.now());
  return db.prepare('SELECT id, name, color, sort_order FROM groups WHERE name = ?').get(String(name).trim());
}

function updateGroup(id, patch) {
  open();
  if (!db.prepare('SELECT id FROM groups WHERE id = ?').get(id)) throw new Error('分组不存在');
  if (id === 1 && patch.name !== undefined && patch.name !== '未分组') throw new Error('未分组不可重命名');
  const fields = [];
  const values = [];
  if (patch.name !== undefined) {
    if (!String(patch.name).trim()) throw new Error('分组名不能为空');
    fields.push('name = ?'); values.push(String(patch.name).trim());
  }
  if (patch.color !== undefined) { fields.push('color = ?'); values.push(patch.color); }
  if (patch.sortOrder !== undefined) { fields.push('sort_order = ?'); values.push(patch.sortOrder); }
  if (!fields.length) return getGroups().find(g => g.id === id);
  values.push(id);
  db.prepare(`UPDATE groups SET ${fields.join(', ')} WHERE id = ?`).run(...values);
  return db.prepare('SELECT id, name, color, sort_order FROM groups WHERE id = ?').get(id);
}

function deleteGroup(id) {
  open();
  if (id === 1) throw new Error('默认分组不可删除');
  db.exec('BEGIN IMMEDIATE');
  try {
    if (!db.prepare('DELETE FROM groups WHERE id = ?').run(id).changes) throw new Error('分组不存在');
    db.exec('UPDATE skill_meta SET group_id = 1 WHERE group_id IS NULL');
    db.exec('UPDATE mcp_meta SET group_id = 1 WHERE group_id IS NULL');
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
  return { ok: true };
}

function getMeta(skillName) {
  open();
  return db.prepare(`
    SELECT m.skill_name, m.group_id, m.tags, m.note, m.pinned, m.hidden,
           g.name AS group_name, g.color AS group_color
    FROM skill_meta m LEFT JOIN groups g ON g.id = m.group_id
    WHERE m.skill_name = ?
  `).get(skillName) || null;
}

function getAllMeta() {
  open();
  return db.prepare(`
    SELECT m.skill_name, m.group_id, m.tags, m.note, m.pinned, m.hidden,
           g.name AS group_name, g.color AS group_color
    FROM skill_meta m LEFT JOIN groups g ON g.id = m.group_id
  `).all();
}

function migrateSkillMeta(skills) {
  open();
  const keys = new Set(db.prepare('SELECT skill_name FROM skill_meta').all().map(row => row.skill_name));
  const moves = skills.filter(skill => !skill.duplicateName && keys.has(skill.name) && !keys.has(skill.id));
  if (!moves.length) return;
  const rename = db.prepare(`
    UPDATE skill_meta SET skill_name = ?
    WHERE skill_name = ? AND NOT EXISTS (SELECT 1 FROM skill_meta WHERE skill_name = ?)
  `);
  db.exec('BEGIN IMMEDIATE');
  try {
    for (const { name, id } of moves) rename.run(id, name, id);
    db.exec('COMMIT');
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}

// 幂等：skill 不存在时插入空元数据，存在时保留用户设置
function ensureMeta(skillName) {
  open();
  db.prepare(`
    INSERT OR IGNORE INTO skill_meta (skill_name, group_id, tags, note, pinned, hidden, updated_at)
    VALUES (?, 1, '', '', 0, 0, ?)
  `).run(skillName, Date.now());
  return getMeta(skillName);
}

function setMeta(skillName, patch) {
  open();
  ensureMeta(skillName);
  const fields = [];
  const values = [];
  if (patch.groupId !== undefined) {
    const group = db.prepare('SELECT id FROM groups WHERE id = ?').get(patch.groupId);
    if (!group) throw new Error('分组不存在');
    fields.push('group_id = ?'); values.push(patch.groupId);
  }
  if (patch.tags !== undefined) {
    if (!Array.isArray(patch.tags)) throw new Error('tags 必须是数组');
    fields.push('tags = ?'); values.push(JSON.stringify(patch.tags));
  }
  if (patch.note !== undefined) { fields.push('note = ?'); values.push(String(patch.note)); }
  if (patch.pinned !== undefined) { fields.push('pinned = ?'); values.push(patch.pinned ? 1 : 0); }
  if (patch.hidden !== undefined) { fields.push('hidden = ?'); values.push(patch.hidden ? 1 : 0); }
  if (fields.length) {
    fields.push('updated_at = ?'); values.push(Date.now());
    values.push(skillName);
    db.prepare(`UPDATE skill_meta SET ${fields.join(', ')} WHERE skill_name = ?`).run(...values);
  }
  return getMeta(skillName);
}

function recordUpdate(skillName, fromCommit, toCommit, status, detail) {
  open();
  db.prepare(`
    INSERT INTO update_history (skill_name, from_commit, to_commit, status, detail, created_at)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(skillName, fromCommit, toCommit, status, detail, Date.now());
}

function getUpdateHistory(skillName, limit = 20) {
  open();
  if (skillName) {
    return db.prepare('SELECT * FROM update_history WHERE skill_name = ? ORDER BY id DESC LIMIT ?')
      .all(skillName, limit);
  }
  return db.prepare('SELECT * FROM update_history ORDER BY id DESC LIMIT ?').all(limit);
}

function recordPlatformEvent(skillName, platform, action) {
  open();
  db.prepare('INSERT INTO platform_events (skill_name, platform, action, created_at) VALUES (?, ?, ?, ?)')
    .run(skillName, platform, action, Date.now());
}

function getSetting(key, fallback = '') {
  open();
  const row = db.prepare('SELECT value FROM settings WHERE key = ?').get(key);
  return row ? row.value : fallback;
}

function setSetting(key, value) {
  open();
  db.prepare('INSERT INTO settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value')
    .run(key, String(value));
}

function getTranslation(hash) {
  open();
  return db.prepare('SELECT source_hash, translated_text, engine, created_at FROM translations WHERE source_hash = ?').get(hash) || null;
}

function saveTranslation(hash, sourceText, translatedText, engine) {
  open();
  db.prepare(`
    INSERT INTO translations (source_hash, source_text, translated_text, engine, created_at)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT(source_hash) DO UPDATE SET translated_text = excluded.translated_text, engine = excluded.engine, created_at = excluded.created_at
  `).run(hash, sourceText, translatedText, engine, Date.now());
}

function clearTranslations() {
  open();
  db.prepare('DELETE FROM translations').run();
}

function getMcpMeta(serverId) {
  open();
  return db.prepare(`
    SELECT m.server_id, m.group_id, m.tags, m.note, m.pinned,
           g.name AS group_name, g.color AS group_color
    FROM mcp_meta m LEFT JOIN groups g ON g.id = m.group_id
    WHERE m.server_id = ?
  `).get(serverId) || null;
}

function ensureMcpMeta(serverId) {
  open();
  db.prepare("INSERT OR IGNORE INTO mcp_meta (server_id, group_id, tags, note, pinned, updated_at) VALUES (?, 1, '', '', 0, ?)")
    .run(serverId, Date.now());
  return getMcpMeta(serverId);
}

function setMcpMeta(serverId, patch) {
  open();
  ensureMcpMeta(serverId);
  const fields = [];
  const values = [];
  if (patch.groupId !== undefined) {
    const group = db.prepare('SELECT id FROM groups WHERE id = ?').get(patch.groupId);
    if (!group) throw new Error('分组不存在');
    fields.push('group_id = ?'); values.push(patch.groupId);
  }
  if (patch.tags !== undefined) {
    if (!Array.isArray(patch.tags)) throw new Error('tags 必须是数组');
    fields.push('tags = ?'); values.push(JSON.stringify(patch.tags));
  }
  if (patch.note !== undefined) { fields.push('note = ?'); values.push(String(patch.note)); }
  if (patch.pinned !== undefined) { fields.push('pinned = ?'); values.push(patch.pinned ? 1 : 0); }
  if (fields.length) {
    fields.push('updated_at = ?'); values.push(Date.now());
    values.push(serverId);
    db.prepare(`UPDATE mcp_meta SET ${fields.join(', ')} WHERE server_id = ?`).run(...values);
  }
  return getMcpMeta(serverId);
}

module.exports = {
  open, close, getGroups, createGroup, updateGroup, deleteGroup,
  getMcpMeta, ensureMcpMeta, setMcpMeta,
  getMeta, getAllMeta, migrateSkillMeta, ensureMeta, setMeta,
  recordUpdate, getUpdateHistory, recordPlatformEvent,
  getSetting, setSetting,
  getTranslation, saveTranslation, clearTranslations,
};
