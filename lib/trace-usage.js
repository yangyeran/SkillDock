'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');

const TRACE_DIR = path.join(config.home, '.workbuddy', 'traces');

// 解析 ~/.workbuddy/traces 下的 JSONL，聚合 Skill 工具调用。
// 只读，不修改宿主日志。返回按 skill 名聚合的调用记录。
function collectUsage(options = {}) {
  const bySkill = new Map();
  const calls = [];
  let files = 0;
  let lines = 0;
  let errors = 0;

  let dirs = [];
  try { dirs = fs.readdirSync(TRACE_DIR, { withFileTypes: true }).filter(d => d.isDirectory()); } catch (_) {}

  for (const dir of dirs) {
    const dirPath = path.join(TRACE_DIR, dir.name);
    let names = [];
    try { names = fs.readdirSync(dirPath).filter(n => n.endsWith('.jsonl')); } catch (_) {}
    for (const name of names) {
      files += 1;
      const file = path.join(dirPath, name);
      let text;
      try { text = fs.readFileSync(file, 'utf8'); } catch (_) { errors += 1; continue; }
      for (const line of text.split(/\r?\n/)) {
        if (!line.trim()) continue;
        lines += 1;
        let event;
        try { event = JSON.parse(line); } catch (_) { errors += 1; continue; }
        if (!event || event.type !== 'span_end') continue;
        const span = event.span || {};
        if (span.name !== 'Skill' && span.toolName !== 'Skill') continue;

        let skillName = '';
        let args = '';
        try {
          const input = typeof span.toolInput === 'string'
            ? JSON.parse(span.toolInput) : (span.toolInput || {});
          skillName = input.skill || '';
          args = typeof input.args === 'string' ? input.args : '';
        } catch (_) {}

        if (typeof skillName !== 'string' || !skillName) continue;
        const call = {
          skill: skillName,
          at: span.startedAt || '',
          duration: Number(span.duration || 0),
          status: span.status || '',
          traceId: span.traceId || '',
          spanId: span.spanId || '',
          args: args.slice(0, 300),
          question: extractQuestion(args),
        };
        calls.push(call);
        if (!bySkill.has(skillName)) {
          bySkill.set(skillName, {
            name: skillName,
            count: 0,
            lastUsed: '',
            firstUsed: '',
            totalDuration: 0,
            failures: 0,
            questions: [],
            traceIds: [],
          });
        }
        const entry = bySkill.get(skillName);
        entry.count += 1;
        entry.totalDuration += call.duration;
        if (call.status && call.status !== 'ok') entry.failures += 1;
        if (!entry.firstUsed || (call.at && call.at < entry.firstUsed)) entry.firstUsed = call.at;
        if (!entry.lastUsed || (call.at && call.at > entry.lastUsed)) entry.lastUsed = call.at;
        if (call.question && entry.questions.length < 5) entry.questions.push(call.question);
        if (call.traceId && !entry.traceIds.includes(call.traceId)) entry.traceIds.push(call.traceId);
      }
    }
  }

  calls.sort((a, b) => String(b.at).localeCompare(String(a.at)));
  for (const entry of bySkill.values()) {
    entry.avgDuration = entry.count ? Math.round(entry.totalDuration / entry.count) : 0;
    delete entry.totalDuration;
    entry.traceCount = entry.traceIds.length;
  }

  return {
    bySkill: Object.fromEntries(bySkill),
    recentCalls: calls.slice(0, options.recentLimit || 30),
    stats: { files, lines, errors, totalCalls: calls.length, uniqueSkills: bySkill.size },
    collectedAt: Date.now(),
    traceDir: TRACE_DIR.replace(/\\/g, '/'),
  };
}

function extractQuestion(args) {
  if (!args) return '';
  // 取参数第一句，去掉常见指令前缀
  let q = String(args).split(/[\n。]/)[0].trim();
  q = q.replace(/^(读取|查看|帮我|请|用|使用|分析|根据)/, '').trim();
  return q.slice(0, 120);
}

// 把 usage 结果与插件索引的 skill 做匹配
function matchIndex(usage, indexedSkills) {
  const indexed = new Map(indexedSkills.map(s => [s.name, s]));
  return Array.from(indexed.values()).map(s => {
    const u = Object.hasOwn(usage.bySkill, s.name) ? usage.bySkill[s.name] : null;
    return {
      name: s.name,
      rootLabel: s.rootLabel || '',
      used: !!u,
      count: u ? u.count : 0,
      lastUsed: u ? u.lastUsed : '',
      avgDuration: u ? u.avgDuration : 0,
      failures: u ? u.failures : 0,
      traceCount: u ? u.traceCount : 0,
    };
  }).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

module.exports = { collectUsage, matchIndex, TRACE_DIR };
