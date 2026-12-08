'use strict';

const path = require('node:path');
const os = require('node:os');

const HOME = process.env.USERPROFILE || os.homedir();
const ROOT = path.resolve(__dirname, '..');

function envPath(name, fallback) {
  return process.env[name] ? path.resolve(process.env[name]) : fallback;
}

const config = {
  root: ROOT,
  home: HOME,
  // 用户级 skill 入口（各平台通过符号链接指向共享源）
  userSkillsDir: envPath('SKILLHUB_USER_SKILLS', path.join(HOME, '.workbuddy', 'skills')),
  // 共享的真实 skill 源目录
  sharedSkillsDir: envPath('SKILLHUB_SHARED_SKILLS', path.join(HOME, '.cc-switch', 'skills')),
  // 额外的用户级 skill 根目录，多个路径用分号分隔
  extraSkillRoots: (process.env.SKILLHUB_EXTRA_ROOTS || path.join(HOME, '.agents', 'skills'))
    .split(';').map(s => s.trim()).filter(Boolean).map(p => path.resolve(p)),
  // cc-switch 数据库（只读，用于来源分类）
  ccSwitchDb: envPath('SKILLHUB_CC_DB', path.join(HOME, '.cc-switch', 'cc-switch.db')),
  // 本插件独立元数据库（可写）
  ownDb: envPath('SKILLHUB_DB', path.join(ROOT, 'data', 'hub.db')),
  // 平台 skill 目录，开关通过增删符号链接实现
  platformDirs: {
    claude: path.join(HOME, '.claude', 'skills'),
    codex: path.join(HOME, '.codex', 'skills'),
    gemini: path.join(HOME, '.gemini', 'skills'),
    workbuddy: path.join(HOME, '.workbuddy', 'skills'),
  },
  server: {
    token: process.env.SKILLHUB_TOKEN || '',
  },
  // 索引分级：组索引 → 组内摘要 → 单 skill 全文
  indexLevels: ['group', 'summary', 'full'],
};

module.exports = config;
