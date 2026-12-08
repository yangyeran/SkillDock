'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const store = require('./store');

function linkStatus(platform, skillName, expectedDir = path.join(config.sharedSkillsDir, skillName)) {
  if (!Object.hasOwn(config.platformDirs, platform) || !skillName || path.basename(skillName) !== skillName || ['.', '..'].includes(skillName)) {
    throw new Error('无效的平台或 Skill 名称');
  }
  const linkPath = path.join(config.platformDirs[platform], skillName);
  const status = { enabled: false, entryName: skillName, linkPath, target: '', state: 'absent' };
  try {
    const stat = fs.lstatSync(linkPath);
    if (!stat.isSymbolicLink()) {
      const matches = stat.isDirectory() && fs.realpathSync(linkPath) === fs.realpathSync(expectedDir);
      return { ...status, enabled: matches, state: matches ? 'real-dir' : 'conflict' };
    }
    status.target = fs.readlinkSync(linkPath);
    const actual = fs.realpathSync(linkPath);
    const matches = actual === fs.realpathSync(expectedDir) && fs.existsSync(path.join(actual, 'SKILL.md'));
    return { ...status, target: actual, enabled: matches, state: matches ? 'link' : 'conflict' };
  } catch (error) {
    if (error.code === 'ENOENT' && !status.target) return status;
    return { ...status, state: 'unverified' };
  }
}

function isEnabled(platform, skillName) {
  return linkStatus(platform, skillName).enabled;
}

// 平台开关：只增删符号链接，不触碰共享真实目录
function toggle(platform, skillName, enabled, options = {}) {
  const sourceDir = options.sourceDir || path.join(config.sharedSkillsDir, skillName);
  const current = linkStatus(platform, skillName, sourceDir);
  if (!['link', 'absent'].includes(current.state)) throw new Error('平台入口由其他目录占用或无法核验');
  const dir = config.platformDirs[platform];
  if (!dir) throw new Error(`未知平台: ${platform}`);
  if (!fs.existsSync(path.join(sourceDir, 'SKILL.md'))) {
    throw new Error(`共享源不存在: ${skillName}`);
  }
  const linkPath = path.join(dir, skillName);

  if (enabled) {
    if (current.enabled && current.state === 'link') {
      return { changed: false, action: 'already-on', platform, skillName };
    }
    if (!options.dryRun) {
      fs.mkdirSync(dir, { recursive: true });
      fs.symlinkSync(sourceDir, linkPath, 'junction');
      store.recordPlatformEvent(skillName, platform, 'enable');
    }
    return { changed: true, action: 'enabled', platform, skillName, target: sourceDir.replace(/\\/g, '/') };
  }

  if (!current.enabled) {
    return { changed: false, action: 'already-off', platform, skillName };
  }
  if (current.state !== 'link') {
    throw new Error(`${platform}/${skillName} 不是符号链接，为避免误删未执行关闭`);
  }
  if (!options.dryRun) {
    fs.unlinkSync(linkPath);
    store.recordPlatformEvent(skillName, platform, 'disable');
  }
  return { changed: true, action: 'disabled', platform, skillName };
}

function listPlatforms() {
  return Object.keys(config.platformDirs).map(name => ({
    name,
    dir: config.platformDirs[name].replace(/\\/g, '/'),
    total: (() => { try { return fs.readdirSync(config.platformDirs[name]).length; } catch (_) { return 0; } })(),
  }));
}

module.exports = { isEnabled, linkStatus, toggle, listPlatforms };
