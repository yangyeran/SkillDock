'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const traceUsage = require('./trace-usage');

const REPORT_DIR = path.join(path.dirname(config.ownDb), 'reports');

function today() {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDate(iso) {
  if (!iso) return '未知';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-CN', { hour12: false });
}

// 同一天的报告按操作时间追加到 SkillDock 数据目录。
function appendUsageReport(indexedSkills, options = {}) {
  const usage = traceUsage.collectUsage();
  const matched = traceUsage.matchIndex(usage, indexedSkills);
  const used = matched.filter(s => s.used);
  const memoryFile = path.join(REPORT_DIR, `${today()}.md`);

  const lines = [
    '',
    '## SkillDock · 索引 Skill 使用情况',
    '',
    `- 统计范围：${usage.stats.files} 个 trace 文件 / ${usage.stats.totalCalls} 次 Skill 调用`,
    `- 索引内被使用：${used.length} 个`,
    '',
  ];

  if (used.length === 0) {
    lines.push('- 暂无索引内的 Skill 被调用记录。');
  } else {
    for (const s of used) {
      const detail = usage.bySkill[s.name];
      lines.push(`### ${s.name}`);
      lines.push(`- 调用 ${s.count} 次 · 涉及 ${s.traceCount} 个会话 · 首次 ${formatDate(detail.firstUsed)} · 最近 ${formatDate(s.lastUsed)}`);
      if (s.failures) lines.push(`- 失败 ${s.failures} 次`);
      lines.push('');
    }
  }

  const unused = matched.filter(s => !s.used).length;
  lines.push(`- 索引内未被使用：${unused} 个`);
  lines.push('');

  if (!options.dryRun) {
    fs.mkdirSync(REPORT_DIR, { recursive: true });
    fs.appendFileSync(memoryFile, lines.join('\n'), 'utf8');
  }
  return { file: memoryFile.replace(/\\/g, '/'), content: lines.join('\n'), used: used.length, stats: usage.stats };
}

module.exports = { appendUsageReport, REPORT_DIR };
