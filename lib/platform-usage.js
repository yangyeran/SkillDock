'use strict';

const sqlite3 = require('node:sqlite');
const config = require('./config');
const traceUsage = require('./trace-usage');

const { DatabaseSync } = sqlite3;

// 按平台聚合使用情况。WorkBuddy 有 skill 级事件，其他平台只有请求级。
function collectPlatformUsage(options = {}) {
  const indexedNames = new Set((options.indexedSkills || []).map(s => s.name));
  const result = {
    platforms: Object.create(null),
    workbuddySkills: [],
    recentCalls: [],
    stats: null,
    collectedAt: Date.now(),
  };

  // WorkBuddy：从 trace 拿 skill 级明细
  const usage = traceUsage.collectUsage();
  result.stats = usage.stats;
  result.recentCalls = usage.recentCalls.slice(0, 20);
  result.workbuddySkills = Object.values(usage.bySkill).map(s => ({
    name: s.name,
    inIndex: indexedNames.has(s.name),
    count: s.count,
    lastUsed: s.lastUsed,
    firstUsed: s.firstUsed,
    traceCount: s.traceCount,
    avgDuration: s.avgDuration,
    failures: s.failures,
    questions: s.questions.slice(0, 3),
  })).sort((a, b) => b.count - a.count);

  result.platforms.workbuddy = {
    label: 'WorkBuddy',
    hasSkillDetail: true,
    requests: 0,
    skillCalls: usage.stats.totalCalls,
    skills: result.workbuddySkills.length,
  };

  // 其他平台：从 cc-switch 请求日志拿请求数（无 skill 级事件）
  if (config.ccSwitchDb && require('node:fs').existsSync(config.ccSwitchDb)) {
    let db;
    try {
      db = new DatabaseSync(config.ccSwitchDb, { readOnly: true });
      const rows = db.prepare(`
        SELECT app_type, COUNT(*) AS requests, MAX(created_at) AS last_at
        FROM proxy_request_logs
        GROUP BY app_type
      `).all();
      for (const row of rows) {
        if (typeof row.app_type !== 'string' || !row.app_type) continue;
        const stamp = new Date(Number(row.last_at) * 1000);
        const lastAt = row.last_at != null && Number.isFinite(stamp.getTime()) ? stamp.toISOString() : '';
        if (row.app_type === 'workbuddy') {
          result.platforms.workbuddy.requests = row.requests;
          result.platforms.workbuddy.lastAt = lastAt;
          continue;
        }
        result.platforms[row.app_type] = {
          label: labelOf(row.app_type),
          hasSkillDetail: false,
          requests: row.requests,
          skillCalls: 0,
          skills: 0,
          lastAt,
          note: '该平台无 Skill 级调用日志',
        };
      }
      db.close();
    } catch (e) {
      if (db) { try { db.close(); } catch (_) {} }
      result.dbError = e.message;
    }
  }

  return result;
}

function labelOf(appType) {
  const labels = {
    workbuddy: 'WorkBuddy', codex: 'Codex', claude: 'Claude',
    agy: 'agy', dsh: 'dsh', gemini: 'Gemini',
  };
  return Object.hasOwn(labels, appType) ? labels[appType] : appType;
}

module.exports = { collectPlatformUsage };
