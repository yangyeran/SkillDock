'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');
const store = require('./store');

const API = 'https://api.github.com';
const activeUpdates = new Set();

function sleep(ms) { return new Promise(r => setTimeout(r, ms)); }

function headers() {
  const h = {
    'Accept': 'application/vnd.github+json',
    'User-Agent': 'skill-hub-updater',
    'X-GitHub-Api-Version': '2022-11-28',
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function ghGet(url) {
  const res = await fetch(url, { headers: headers(), signal: AbortSignal.timeout(15000) });
  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status}: ${url}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

function readVersionJson(skill) {
  const file = path.join(skill.realPath, 'version.json');
  if (!fs.existsSync(file)) return {};
  try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch (_) { return {}; }
}

function localCommit(skill, versionJson) {
  if (versionJson.last_commit_sha) return versionJson.last_commit_sha;
  return store.getSetting(`commit:${skill.name}`, '');
}

async function latestCommit(skill) {
  const repo = skill.source.upstreamRepo;
  if (!repo) return { sha: '', date: '', message: '' };
  // 优先按 skill 在上游仓库中的路径过滤；没有路径则按整仓库最新提交
  if (!/^[a-zA-Z0-9_.-]+\/[a-zA-Z0-9_.-]+$/.test(repo) || repo.split('/').some(s => /^\.{1,2}$/.test(s))) {
    throw new Error('上游仓库须使用 owner/repo 格式');
  }
  let url = `${API}/repos/${repo}/commits?per_page=1`;
  if (skill.source.branch) url += `&sha=${encodeURIComponent(skill.source.branch)}`;
  if (skill.source.upstreamPath && skill.source.upstreamPath !== '.') {
    url += `&path=${encodeURIComponent(skill.source.upstreamPath)}`;
  }
  const commits = await ghGet(url);
  if (!Array.isArray(commits) || !commits.length) return { sha: '', date: '', message: '' };
  const c = commits[0];
  return {
    sha: c.sha,
    date: c.commit && c.commit.committer ? c.commit.committer.date : '',
    message: c.commit ? String(c.commit.message).split('\n')[0] : '',
  };
}

// 批量检查更新。失败按 skill 隔离，不中断整体
async function checkUpdates(skills, options = {}) {
  const targets = skills.filter(s => s.source.kind === 'repo' && s.source.upstreamRepo);
  const results = [];
  for (const skill of targets) {
    try {
      if (skill.duplicateName) throw new Error('同名 Skill 来源不唯一');
      const vj = readVersionJson(skill);
      const local = localCommit(skill, vj);
      const remote = await latestCommit(skill);
      let status;
      let updateAvailable = false;
      if (!remote.sha) {
        status = 'check-failed';
      } else if (!local) {
        // 无本地基线时不报"有新版本"：首次检查把远端 commit 记为追踪基线。
        // 这样避免把全部 skill 误报为可更新（假阳性）。
        if (remote.sha && !options.dryRun) store.setSetting(`commit:${skill.name}`, remote.sha);
        status = 'baseline-set';
      } else if (remote.sha !== local) {
        updateAvailable = true;
        status = 'update-available';
      } else {
        status = 'up-to-date';
      }
      results.push({
        name: skill.name,
        repo: skill.source.upstreamRepo,
        localCommit: local,
        remoteCommit: remote.sha,
        remoteDate: remote.date,
        remoteMessage: remote.message,
        updateAvailable,
        status,
      });
    } catch (err) {
      results.push({
        name: skill.name,
        repo: skill.source.upstreamRepo,
        status: 'error',
        error: err.message,
        updateAvailable: false,
      });
    }
    if (!options.noDelay) await sleep(80);
  }
  return {
    checkedAt: Date.now(),
    count: results.length,
    updateCount: results.filter(r => r.updateAvailable).length,
    results,
  };
}

// 先在同一卷的临时副本准备全部文件，下载与校验成功后再替换原目录。
async function applyUpdate(skillName, options = {}) {
  const skill = require('./scanner').scanSkills().skills.find(s => s.name === skillName);
  if (!skill || skill.duplicateName) throw new Error('Skill 不存在或同名来源不唯一');
  const repo = skill.source.upstreamRepo;
  const subPath = skill.source.upstreamPath;
  if (!repo || !subPath) throw new Error('请先在 version.json 明确 upstream_repo 和 upstream_path（仓库根目录用 .）');
  if (subPath !== '.') validateRelativePath(subPath);
  const targetDir = fs.realpathSync(skill.realPath);
  const roots = [config.userSkillsDir, config.sharedSkillsDir, ...config.extraSkillRoots, ...Object.values(config.platformDirs)];
  if (!roots.some(dir => fs.existsSync(dir) && !path.relative(fs.realpathSync(dir), path.dirname(targetDir)))) {
    throw new Error('链接目标在配置的用户 Skill 根目录之外，仅支持查看');
  }
  if (activeUpdates.has(targetDir)) throw new Error('该 Skill 正在更新');
  activeUpdates.add(targetDir);
  let tempDir;
  let oldDir;
  try {
    const remote = await latestCommit(skill);
    if (!remote.sha) throw new Error('上游没有返回提交');
    const files = await listRepoFiles(repo, subPath, remote.sha);
    const plan = {
      skill: skillName, repo, fromCommit: localCommit(skill, readVersionJson(skill)),
      toCommit: remote.sha, targetDir, files: files.map(f => path.join(targetDir, f.relative)),
    };
    if (options.dryRun) return plan;

    const backupRoot = path.resolve(path.dirname(config.ownDb), 'backups');
    if (!path.relative(targetDir, backupRoot).startsWith('..' + path.sep) &&
        !path.isAbsolute(path.relative(targetDir, backupRoot))) throw new Error('备份目录位于 Skill 目录内');
    const contents = new Map();
    for (const file of files) {
      const url = `${API}/repos/${repo}/git/blobs/${encodeURIComponent(file.sha)}`;
      const blob = await ghGet(url);
      if (blob.encoding !== 'base64' || typeof blob.content !== 'string') throw new Error(`读取文件失败: ${file.path}`);
      const content = Buffer.from(blob.content, 'base64');
      if (content.length !== file.size) throw new Error(`文件大小不符: ${file.path}`);
      contents.set(file.relative, content);
    }
    tempDir = fs.mkdtempSync(path.join(path.dirname(targetDir), '.skilldock-update-'));
    const stage = path.join(tempDir, 'stage');
    copyDir(targetDir, stage);
    for (const file of files) {
      let content = contents.get(file.relative);
      const dest = path.join(stage, file.relative);
      if (file.relative === 'SKILL.md') {
        content = Buffer.from(mergeFrontmatter(fs.readFileSync(dest, 'utf8'), content.toString('utf8')));
      }
      fs.mkdirSync(path.dirname(dest), { recursive: true });
      fs.writeFileSync(dest, content);
      if (process.platform !== 'win32') fs.chmodSync(dest, file.mode === '100755' ? 0o755 : 0o644);
    }
    const versionFile = path.join(stage, 'version.json');
    // 安装时声明的上游和路径属于本地配置，保持原值。
    const version = readVersionJson(skill);
    const now = new Date().toISOString();
    fs.writeFileSync(versionFile, JSON.stringify({
      ...version, last_commit_sha: remote.sha, last_commit_message: remote.message,
      last_commit_date: remote.date, last_update_time: now, last_check_time: now,
    }, null, 2) + '\n');
    const backupParent = path.join(backupRoot, skill.dirName);
    fs.mkdirSync(backupParent, { recursive: true });
    plan.backupDir = fs.mkdtempSync(path.join(backupParent, 'update-'));
    copyDir(targetDir, plan.backupDir);
    oldDir = path.join(tempDir, 'original');
    fs.renameSync(targetDir, oldDir);
    try {
      fs.renameSync(stage, targetDir);
    } catch (error) {
      fs.renameSync(oldDir, targetDir);
      throw error;
    }
    oldDir = undefined;
    store.recordUpdate(skillName, plan.fromCommit, remote.sha, 'success', `更新 ${plan.files.length} 个文件`);
    return plan;
  } finally {
    activeUpdates.delete(targetDir);
    // 如果回滚因外部占用失败，保留原目录和暂存内容以供恢复。
    if (tempDir && (!oldDir || !fs.existsSync(oldDir))) fs.rmSync(tempDir, { recursive: true, force: true });
  }
}

function validateRelativePath(value) {
  if (typeof value !== 'string' || value.split('/').some(part =>
    !part || /[\\:*?"<>|\x00-\x1f]/.test(part) || /[. ]$/.test(part) ||
    /^\.git$/i.test(part) || /^(con|prn|aux|nul|com[1-9]|lpt[1-9])(?:\.|$)/i.test(part))) {
    throw new Error('上游路径含无效文件名');
  }
}

async function listRepoFiles(repo, subPath, ref) {
  const tree = await ghGet(`${API}/repos/${repo}/git/trees/${encodeURIComponent(ref)}?recursive=1`);
  if (tree.truncated || !Array.isArray(tree.tree)) throw new Error('上游文件清单不完整');
  const prefix = subPath === '.' ? '' : subPath + '/';
  const files = [];
  const seen = new Set();
  let size = 0;
  for (const item of tree.tree) {
    if (!item.path.startsWith(prefix) || item.type === 'tree') continue;
    const relative = item.path.slice(prefix.length);
    validateRelativePath(relative);
    if (!['100644', '100755'].includes(item.mode) || item.type !== 'blob') throw new Error('上游含链接或子模块');
    if (relative.endsWith('/SKILL.md')) throw new Error('该上游目录还包含其他 Skill，请缩小 upstream_path');
    const key = process.platform === 'win32' ? relative.toLowerCase() : relative;
    if (seen.has(key)) throw new Error('上游含同名文件');
    seen.add(key);
    files.push({ ...item, relative });
    size += item.size;
    if (files.length > 1000 || !Number.isSafeInteger(size) || size > 32 * 1024 * 1024) throw new Error('该目录超过更新大小限制');
  }
  if (!files.some(f => f.relative === 'SKILL.md')) throw new Error('指定上游目录缺少 SKILL.md');
  return files;
}

// 取本地 frontmatter 块（含 ---），上游正文保留
function mergeFrontmatter(localText, upstreamText) {
  const m = String(localText).match(/^---\s*\r?\n[\s\S]*?\r?\n---\s*\r?\n/);
  if (!m) return upstreamText;
  const body = String(upstreamText).replace(/^---\s*\r?\n[\s\S]*?\r?\n---\s*\r?\n/, '');
  return m[0] + body;
}

function copyDir(src, dest) {
  if (!fs.existsSync(src)) return;
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const s = path.join(src, entry.name);
    const d = path.join(dest, entry.name);
    if (entry.isDirectory()) copyDir(s, d);
    else if (entry.isFile()) fs.copyFileSync(s, d);
    else throw new Error(`目录包含链接或特殊文件，无法安全更新: ${entry.name}`);
  }
}

module.exports = { checkUpdates, applyUpdate, latestCommit, listRepoFiles };
