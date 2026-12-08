'use strict';

const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');
const store = require('./store');

function parseJson(value, fallback) {
  if (!value) return fallback;
  try { return JSON.parse(value); } catch (_) { return fallback; }
}

function describeConfig(cfg) {
  const parts = [];
  if (cfg.type) parts.push(`类型 ${cfg.type}`);
  if (cfg.command) parts.push(path.basename(String(cfg.command)));
  if (cfg.url || cfg.httpUrl) parts.push('HTTP');
  return parts.join(' · ') || '未配置启动方式';
}

const PLATFORM_MAP = [
  'claude', 'codex', 'gemini', 'grokbuild', 'opencode', 'hermes',
  'mcode', 'pi', 'agy', 'kimi', 'omp', 'dsh', 'copilot',
  'workbuddy', 'codebuddy', 'zcode', 'qoder',
];

// 只读 cc-switch.db 的 mcp_servers，不写入该库
function scanMcpServers() {
  const servers = [];
  if (!fs.existsSync(config.ccSwitchDb)) {
    return { servers, error: 'cc-switch.db 不存在', scannedAt: Date.now() };
  }
  let db;
  try {
    db = new DatabaseSync(config.ccSwitchDb, { readOnly: true });
    const cols = db.prepare('pragma table_info(mcp_servers)').all().map(r => r.name);
    const rows = db.prepare('select * from mcp_servers').all();
    for (const row of rows) {
      const cfg = parseJson(row.server_config, {}) || {};
      const platforms = {};
      for (const p of PLATFORM_MAP) {
        const key = `enabled_${p}`;
        if (cols.includes(key)) platforms[p] = !!row[key];
      }
      const meta = store.getMcpMeta(row.id) || {};
      let tags = [];
      try { tags = meta.tags ? JSON.parse(meta.tags) : parseJson(row.tags, []); } catch (_) {}
      servers.push({
        id: row.id,
        name: row.name,
        description: row.description || describeConfig(cfg),
        rawDescription: row.description || '',
        homepage: row.homepage || '',
        docs: row.docs || '',
        tags,
        command: cfg.command ? path.basename(String(cfg.command)) : '',
        type: cfg.type || '',
        configSummary: describeConfig(cfg),
        platforms,
        group: meta.group_name || '未分组',
        groupId: meta.group_id || 1,
        note: meta.note || '',
        pinned: !!meta.pinned,
      });
    }
    db.close();
  } catch (err) {
    if (db) { try { db.close(); } catch (_) {} }
    return { servers, error: err.message, scannedAt: Date.now() };
  }
  for (const s of servers) store.ensureMcpMeta(s.id);
  return {
    servers,
    error: '',
    scannedAt: Date.now(),
    summary: {
      total: servers.length,
      enabledWorkbuddy: servers.filter(s => s.platforms.workbuddy).length,
      enabledClaude: servers.filter(s => s.platforms.claude).length,
      enabledCodex: servers.filter(s => s.platforms.codex).length,
    },
  };
}

module.exports = { scanMcpServers, PLATFORM_MAP };
