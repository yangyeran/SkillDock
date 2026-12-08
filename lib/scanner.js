'use strict';

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const { DatabaseSync } = require('node:sqlite');
const config = require('./config');
const { linkStatus } = require('./platforms');

// 解析 YAML frontmatter 的极简实现，只取顶层 key: value
function parseFrontmatter(text) {
  const result = Object.create(null);
  if (!text) return result;
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  if (lines.shift() !== '---') return result;
  const end = lines.findIndex(line => line.trimEnd() === '---');
  if (end < 0) return result;
  lines.length = end;
  for (let i = 0; i < lines.length; i++) {
    const field = lines[i].match(/^([A-Za-z_][A-Za-z0-9_-]*):\s*(.*)$/);
    if (!field) continue;
    const key = field[1];
    let value = field[2].trim();
    if (key === 'description' && (!value || /^[|>][+-]?$/.test(value))) {
      const parts = [];
      while (i + 1 < lines.length && (!lines[i + 1].trim() || /^\s/.test(lines[i + 1]))) {
        parts.push(lines[++i].trim());
      }
      value = parts.join(value.startsWith('|') ? '\n' : ' ').trim();
    }
    if ((value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    result[key] = value;
  }
  return result;
}

function readSkillDoc(skillDir) {
  const skillFile = path.join(skillDir, 'SKILL.md');
  try {
    const text = fs.readFileSync(skillFile, 'utf8');
    return { text, frontmatter: parseFrontmatter(text) };
  } catch (err) {
    return { text: '', frontmatter: {}, error: err.code || err.message };
  }
}

// 读取 cc-switch 来源分类（只读，不阻塞应用写入）
function readCcSwitchSources() {
  const map = new Map();
  if (!fs.existsSync(config.ccSwitchDb)) return map;
  let db;
  try {
    db = new DatabaseSync(config.ccSwitchDb, { readOnly: true });
    const rows = db.prepare(`
      SELECT name, repo_owner, repo_name, repo_branch, readme_url,
             installed_at, content_hash
      FROM skills
    `).all();
    for (const row of rows) {
      map.set(row.name, row);
    }
    db.close();
  } catch (err) {
    if (db) { try { db.close(); } catch (_) {} }
    map.__error = err.message;
  }
  return map;
}

function classifySource(skillName, frontmatter, ccRow, realDir) {
  // 1) 自带 version.json 且声明上游仓库的，优先级最高
  const versionFile = path.join(realDir, 'version.json');
  if (fs.existsSync(versionFile)) {
    try {
      const v = JSON.parse(fs.readFileSync(versionFile, 'utf8'));
      if (v.upstream_repo) {
        return {
          kind: 'repo',
          origin: 'version.json',
          upstreamRepo: v.upstream_repo,
          upstreamPath: v.upstream_path || '',
          branch: v.branch || '',
          lastCommit: v.last_commit_sha || '',
          readmeUrl: '',
        };
      }
    } catch (_) {}
  }
  // 2) cc-switch 记录的仓库来源
  if (ccRow && ccRow.repo_owner) {
    return {
      kind: 'repo',
      origin: 'cc-switch',
      upstreamRepo: `${ccRow.repo_owner}/${ccRow.repo_name}`,
      upstreamPath: '',
      branch: ccRow.repo_branch || '',
      lastCommit: '',
      readmeUrl: ccRow.readme_url || '',
    };
  }
  // 3) SKILL.md frontmatter 声明的 homepage
  const homepageRepo = extractRepoSlug(frontmatter.homepage);
  if (homepageRepo) {
    return {
      kind: 'repo',
      origin: 'frontmatter',
      upstreamRepo: homepageRepo,
      upstreamPath: '',
      branch: '',
      lastCommit: '',
      readmeUrl: frontmatter.homepage,
    };
  }
  return {
    kind: 'local',
    origin: ccRow ? 'cc-switch' : 'filesystem',
    upstreamRepo: '',
    upstreamPath: '',
    branch: '',
    lastCommit: '',
    readmeUrl: '',
  };
}

function extractRepoSlug(url) {
  try {
    const u = new URL(url);
    if (u.protocol !== 'https:' || u.hostname !== 'github.com') return '';
    const match = u.pathname.match(/^\/([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+)(?:\/|$)/);
    return match ? `${match[1]}/${match[2].replace(/\.git$/i, '')}` : '';
  } catch { return ''; }
}

function listEntries(dir) {
  try { return fs.readdirSync(dir, { withFileTypes: true }); } catch (_) { return []; }
}

function rootLabel(dir) {
  const parts = dir.replace(/\\/g, '/').split('/').filter(Boolean);
  const parent = parts.at(-2) || 'user';
  const leaf = parts.at(-1) || 'skills';
  return `${parent.replace(/^\./, '')}/${leaf}`;
}

// 主扫描：多根收集 → realpath 去重 → 同名不同实体保留并标记冲突
function scanSkills() {
  const sources = readCcSwitchSources();
  const skills = [];
  const seenRealPaths = new Set();
  const roots = new Map();
  const platformDirectories = Object.entries(config.platformDirs);
  const platformEntries = new Map(platformDirectories.map(([platform]) => [platform, new Map()]));

  function addRoot(dir, kind) {
    if (fs.existsSync(dir) && !roots.has(dir)) roots.set(dir, { dir, kind });
  }
  addRoot(config.userSkillsDir, 'entry');
  addRoot(config.sharedSkillsDir, 'shared');
  for (const dir of config.extraSkillRoots) addRoot(dir, 'extra');
  for (const [, dir] of platformDirectories) addRoot(dir, 'platform');

  const debug = { roots: [], skippedDuplicate: 0, skippedNoDoc: 0, conflicts: [] };

  for (const root of roots.values()) {
    let rootReal;
    try { rootReal = fs.realpathSync(root.dir); } catch (_) { rootReal = root.dir; }
    debug.roots.push({ input: root.dir.replace(/\\/g, '/'), real: rootReal.replace(/\\/g, '/'), kind: root.kind });
    const label = rootLabel(root.dir);
    const entries = listEntries(root.dir);
    const platformsAtRoot = platformDirectories.filter(([, dir]) => dir === root.dir);

    for (const entry of entries) {
      if (entry.name.startsWith('.') || entry.name.startsWith('_')) continue;
      if (!entry.isDirectory() && !entry.isSymbolicLink()) continue;
      const entryPath = path.join(root.dir, entry.name);
      let realPath = entryPath;
      try { realPath = fs.realpathSync(entryPath); } catch (_) {}
      try {
        if (!fs.lstatSync(path.join(realPath, 'SKILL.md')).isFile()) { debug.skippedNoDoc++; continue; }
      } catch { debug.skippedNoDoc++; continue; }

      // 同一实体（符号链接指向同一真实目录）只收一次
      const canonical = process.platform === 'win32' ? realPath.toLowerCase() : realPath;
      const id = `skill:${crypto.createHash('sha256').update(canonical).digest('hex')}`;
      for (const [platform] of platformsAtRoot) {
        const status = linkStatus(platform, entry.name, realPath);
        if (!status.enabled) continue;
        const byId = platformEntries.get(platform);
        if (!byId.has(id)) byId.set(id, []);
        byId.get(id).push(status);
      }
      if (seenRealPaths.has(canonical)) { debug.skippedDuplicate += 1; continue; }
      seenRealPaths.add(canonical);

      const { text, frontmatter, error } = readSkillDoc(realPath);
      const name = frontmatter.name || entry.name;
      const ccRow = sources.get(entry.name) || null;
      const source = classifySource(entry.name, frontmatter, ccRow, realPath);

      skills.push({
        id,
        name,
        dirName: path.basename(realPath),
        displayName: frontmatter.display_name || frontmatter.name || name,
        description: frontmatter.description || (ccRow && ccRow.description) || '',
        version: frontmatter.version || '',
        linkPath: entryPath.replace(/\\/g, '/'),
        realPath: realPath.replace(/\\/g, '/'),
        rootLabel: label,
        rootKind: root.kind,
        isLink: realPath !== entryPath,
        source,
        platforms: {},
        platformStatus: {},
        installedAt: ccRow ? ccRow.installed_at : 0,
        contentHash: ccRow ? ccRow.content_hash : '',
        docError: error || '',
        docLength: Buffer.byteLength(text, 'utf8'),
        contentHashLocal: crypto.createHash('sha256').update(text).digest('hex'),
      });
    }
  }

  // 同名 skill 出现在多个不同实体 → 标记冲突
  const byName = new Map();
  for (const s of skills) {
    if (!byName.has(s.name)) byName.set(s.name, []);
    byName.get(s.name).push(s);
    for (const [platform, byId] of platformEntries) {
      const entries = byId.get(s.id) || [];
      let status = entries[0] || linkStatus(platform, s.dirName, s.realPath);
      if (entries.length > 1) status = { ...status, state: 'multiple-links', entries };
      s.platformStatus[platform] = status;
      s.platforms[platform] = status.enabled;
    }
  }
  for (const [name, group] of byName) {
    if (group.length > 1) {
      debug.conflicts.push({ name, roots: group.map(s => s.rootLabel), paths: group.map(s => s.realPath) });
      group.forEach((s, i) => {
        s.duplicateName = true;
        s.duplicateIndex = i + 1;
      });
      for (const [platform] of platformDirectories) {
        const visible = group.find(skill => skill.platforms[platform]);
        if (!visible) continue;
        for (const skill of group) {
          const status = skill.platformStatus[platform];
          if (status.state === 'absent') {
            skill.platformStatus[platform] = { ...status, state: 'name-conflict', target: visible.realPath };
          }
        }
      }
    }
  }

  return {
    skills,
    sourceError: sources.__error || '',
    scannedAt: Date.now(),
    debug,
    summary: {
      total: skills.length,
      repo: skills.filter(s => s.source.kind === 'repo').length,
      local: skills.filter(s => s.source.kind === 'local').length,
      link: skills.filter(s => s.isLink).length,
      roots: debug.roots.length,
      duplicates: debug.skippedDuplicate,
      nameConflicts: debug.conflicts.length,
    },
  };
}

module.exports = { scanSkills, parseFrontmatter, readCcSwitchSources, classifySource, extractRepoSlug };
