'use strict';

const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const config = require('./lib/config');
const scanner = require('./lib/scanner');
const store = require('./lib/store');
const platforms = require('./lib/platforms');
const updater = require('./lib/updater');
const translator = require('./lib/translator');
const mcp = require('./lib/mcp');
const mcpBridge = require('./lib/mcp-bridge');
const traceUsage = require('./lib/trace-usage');
const usageReport = require('./lib/usage-report');
const platformUsage = require('./lib/platform-usage');

const ROOT = __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
};

// skilldock 默认端口 4173（沿用原 README），可用 SKILLHUB_PORT 覆盖
const PORT = process.env.SKILLHUB_PORT || process.env.PORT || 4173;
const HOST = process.env.SKILLHUB_HOST || '127.0.0.1';

function json(res, status, data) {
  res.writeHead(status, { 'Content-Type': MIME['.json'], 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return (async () => {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 1_000_000) throw Object.assign(new Error('请求体超过限制'), { status: 413 });
      chunks.push(chunk);
    }
    try {
      const body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
      if (!body || typeof body !== 'object' || Array.isArray(body)) throw new Error();
      return body;
    } catch {
      throw Object.assign(new Error('请求体必须是 JSON 对象'), { status: 400 });
    }
  })();
}

function checkToken(req) {
  if (!config.server.token) return true;
  const basic = Buffer.from(`skilldock:${config.server.token}`).toString('base64');
  return req.headers['x-skillhub-token'] === config.server.token || req.headers.authorization === `Basic ${basic}`;
}

// SkillDock 的样式类使用语义色名，把十六进制颜色映射到最接近的语义色
function semanticColor(hex) {
  const map = {
    '#888780': 'blue', '#378ADD': 'blue', '#185FA5': 'blue',
    '#1D9E75': 'green', '#84E18C': 'green', '#0F6E56': 'green',
    '#A32D2D': 'rose', '#D4537E': 'rose', '#FF9C9D': 'rose',
    '#7F77DD': 'purple', '#C3A5FF': 'purple',
    '#BA7517': 'amber', '#F2C879': 'amber',
  };
  return map[String(hex || '').toUpperCase()] || 'blue';
}

// 把 scanner 结果映射成 skilldock 页面需要的字段，同时保留来源/平台/更新信息
function buildManifest() {
  const scan = scanner.scanSkills();
  store.migrateSkillMeta(scan.skills);
  const metas = store.getAllMeta();
  const metaMap = new Map(metas.map(m => [m.skill_name, m]));

  const skills = scan.skills.map((s, i) => {
    const m = metaMap.get(s.id) || {};
    let tags = [];
    try { tags = m.tags ? JSON.parse(m.tags) : []; } catch (_) {}
    const summaryKb = Math.max(0.1, Math.round((Buffer.byteLength(s.description, 'utf8') / 1024) * 10) / 10);
    const fullKb = Math.max(summaryKb, Math.round((s.docLength / 1024) * 10) / 10);
    return {
      // skilldock 原有字段
      id: s.id,
      name: s.name,
      symbol: /^[a-z0-9]$/i.test(s.name.charAt(0)) ? s.name.charAt(0).toUpperCase() : ['⌘', '◈', '✦', '≋', '▦'][i % 5],
      color: ['green', 'blue', 'amber', 'purple', 'rose'][i % 5],
      group: m.group_name || '未分组',
      description: s.description || '这个 Skill 没有提供描述。',
      location: s.isLink ? `共享源 / ${s.name}` : `本地 / ${s.name}`,
      fullPath: s.realPath,
      indexSize: summaryKb,
      fullSize: fullKb,
      lastUsed: null,
      tags,
      sourceRoot: s.realPath,
      rootLabel: s.rootLabel,
      rootKind: s.rootKind,
      duplicateName: !!s.duplicateName,
      duplicateIndex: s.duplicateIndex || 0,
      contentHashLocal: s.contentHashLocal.slice(0, 12),
      contentHash: s.contentHash,
      scope: 'user',
      // 新增：来源分类
      kind: s.source.kind,
      upstreamRepo: s.source.upstreamRepo,
      upstreamPath: s.source.upstreamPath,
      branch: s.source.branch,
      readmeUrl: s.source.readmeUrl,
      version: s.version,
      installedAt: s.installedAt,
      // 新增：平台启用状态
      platforms: s.platforms,
      platformStatus: s.platformStatus,
      isLink: s.isLink,
      linkPath: s.linkPath,
      note: m.note || '',
      pinned: !!m.pinned,
    };
  });

  return {
    schemaVersion: 2,
    scope: 'user',
    generatedAt: new Date(scan.scannedAt).toISOString(),
    roots: scan.debug.roots,
    skills,
    groups: store.getGroups().map(g => ({
      id: g.id,
      name: g.name,
      color: semanticColor(g.color),
      sortOrder: g.sort_order,
    })),
    summary: scan.summary,
    debug: scan.debug,
    sourceError: scan.sourceError,
    platforms: platforms.listPlatforms(),
  };
}

function requireSkill(skills, id, legacyName) {
  if (!id && !legacyName) throw Object.assign(new Error('缺少 Skill 标识'), { status: 400 });
  const skill = id ? skills.find(s => s.id === id) : skills.find(s => s.name === legacyName);
  if (!skill) throw Object.assign(new Error('Skill 不存在，请刷新索引'), { status: 404 });
  if (!id && skill.duplicateName) {
    throw Object.assign(new Error('同名 Skill 来源不唯一，请选择具体来源'), { status: 409 });
  }
  return skill;
}

async function handleApi(req, res, url) {
  const p = url.pathname;
  const method = req.method;

  if (p === '/api/overview' && method === 'GET') {
    return json(res, 200, buildManifest());
  }

  // Skill 使用监控：解析宿主 trace，与插件索引匹配
  if (p === '/api/skill/usage' && method === 'GET') {
    const usage = traceUsage.collectUsage();
    const indexed = traceUsage.matchIndex(usage, scanner.scanSkills().skills);
    const detailName = url.searchParams.get('name');
    const detail = detailName ? {
      name: detailName,
      calls: usage.recentCalls.filter(c => c.skill === detailName),
      summary: usage.bySkill[detailName] || null,
    } : null;
    return json(res, 200, {
      ok: true,
      stats: usage.stats,
      indexed,
      used: indexed.filter(s => s.used).length,
      recentCalls: usage.recentCalls.slice(0, 20),
      detail,
      traceDir: usage.traceDir,
    });
  }

  // 按平台聚合的使用情况，供 debug 徽章悬浮卡片使用
  if (p === '/api/usage/platforms' && method === 'GET') {
    try {
      const data = platformUsage.collectPlatformUsage({ indexedSkills: scanner.scanSkills().skills });
      return json(res, 200, { ok: true, ...data });
    }
    catch (e) { return json(res, 500, { error: e.message }); }
  }

  // 把使用情况写入工作区 memory，让宿主会话开场即可看到
  if (p === '/api/skill/usage/report' && method === 'POST') {
    const body = await readBody(req);
    try {
      const result = usageReport.appendUsageReport(scanner.scanSkills().skills, { dryRun: !!body.dryRun });
      return json(res, 200, { ok: true, ...result });
    } catch (e) { return json(res, 500, { error: e.message }); }
  }

  if (p === '/api/mcp/overview' && method === 'GET') {
    const scan = mcp.scanMcpServers();
    return json(res, 200, {
      ok: true,
      servers: scan.servers.map(({ id, name, platforms, group, groupId, note, pinned }) => ({
        id, name, platforms, group, groupId, note, pinned,
      })),
      summary: scan.summary,
      error: scan.error,
      scannedAt: scan.scannedAt,
      groups: store.getGroups().map(g => ({
        id: g.id, name: g.name, color: semanticColor(g.color),
      })),
      platforms: mcp.PLATFORM_MAP,
    });
  }

  // 从各平台配置文件直接发现（不依赖 cc-switch），用于跨平台分发
  if (p === '/api/mcp/discover' && method === 'GET') {
    const scan = mcpBridge.discover();
    return json(res, 200, {
      ok: true, ...scan, targets: mcpBridge.targets(),
      servers: scan.servers.map(({ name, platforms, configuredIn, primaryConfig }) => ({
        name, platforms, configuredIn, primaryConfig,
      })),
    });
  }

  if (p === '/api/mcp/sync' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.platform) return json(res, 400, { error: '缺少 name / platform' });
    try {
      const result = mcpBridge.sync(body.name, body.platform, { dryRun: !!body.dryRun, source: body.source });
      const { config: privateConfig, ...publicResult } = result;
      return json(res, 200, { ok: true, result: publicResult });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/mcp/unsync' && method === 'POST') {
    const body = await readBody(req);
    if (!body.name || !body.platform) return json(res, 400, { error: '缺少 name / platform' });
    try {
      const result = mcpBridge.unsync(body.name, body.platform, { dryRun: !!body.dryRun });
      return json(res, 200, { ok: true, result });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/mcp/meta' && method === 'POST') {
    const body = await readBody(req);
    if (!body.id) return json(res, 400, { error: '缺少 id' });
    try { return json(res, 200, { ok: true, meta: store.setMcpMeta(body.id, body) }); }
    catch (e) { return json(res, 400, { error: e.message }); }
  }

  // 调试：直接吐出扫描细节，用于验证多根去重与冲突判定
  if (p === '/api/debug/scan' && method === 'GET') {
    const scan = scanner.scanSkills();
    return json(res, 200, {
      ok: true,
      summary: scan.summary,
      debug: scan.debug,
      roots: config.extraSkillRoots.map(r => r.replace(/\\/g, '/')),
      entries: scan.skills.map(s => ({
        name: s.name, root: s.rootLabel, real: s.realPath,
        duplicate: !!s.duplicateName, hash: s.contentHashLocal.slice(0, 12),
      })),
    });
  }

  if (p === '/api/skill' && method === 'GET') {
    const skill = requireSkill(scanner.scanSkills().skills, url.searchParams.get('id'), url.searchParams.get('name'));
    store.migrateSkillMeta([skill]);
    const docFile = path.join(skill.realPath, 'SKILL.md');
    const doc = fs.existsSync(docFile) ? fs.readFileSync(docFile, 'utf8') : '';
    return json(res, 200, { id: skill.id, name: skill.name, doc, meta: store.getMeta(skill.id) });
  }

  if (p === '/api/skill/meta' && method === 'POST') {
    const body = await readBody(req);
    const skill = requireSkill(scanner.scanSkills().skills, body.id, body.name);
    store.migrateSkillMeta([skill]);
    try { return json(res, 200, { ok: true, meta: store.setMeta(skill.id, body) }); }
    catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/groups' && method === 'POST') {
    const body = await readBody(req);
    try { return json(res, 200, { ok: true, group: store.createGroup(body.name, body.color) }); }
    catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p.startsWith('/api/groups/') && method === 'POST') {
    const id = Number(p.split('/').pop());
    const body = await readBody(req);
    try {
      if (body.delete) { store.deleteGroup(id); return json(res, 200, { ok: true }); }
      return json(res, 200, { ok: true, group: store.updateGroup(id, body) });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/platform' && method === 'POST') {
    const body = await readBody(req);
    if (!Object.hasOwn(config.platformDirs, body.platform) || typeof body.enabled !== 'boolean') {
      return json(res, 400, { error: '请指定有效的平台和开关状态' });
    }
    const scanned = scanner.scanSkills().skills;
    const skill = requireSkill(scanned, body.id, body.skill);
    const current = skill.platformStatus[body.platform];
    if (!['link', 'absent'].includes(current.state)) {
      return json(res, 409, { error: '该平台存在同名入口、独立目录或无法唯一核验的链接' });
    }
    try {
      const entryName = current.entryName || skill.dirName;
      const result = platforms.toggle(body.platform, entryName, body.enabled, {
        dryRun: !!body.dryRun, sourceDir: skill.realPath,
      });
      const updated = result.changed && !body.dryRun ? scanner.scanSkills().skills : scanned;
      const affected = updated.map(s => ({ id: s.id, status: s.platformStatus[body.platform] }));
      // 某些来源只通过该入口被扫描到，移除入口后用操作的路径核验状态。
      const status = affected.find(s => s.id === skill.id)?.status ||
        platforms.linkStatus(body.platform, entryName, skill.realPath);
      return json(res, 200, { ok: true, result, status, affected });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/updates/check' && method === 'POST') {
    const body = await readBody(req);
    try {
      const skills = scanner.scanSkills().skills;
      const targets = body.skill ? skills.filter(s => s.name === body.skill) : skills;
      const result = await updater.checkUpdates(targets, { dryRun: !!body.dryRun });
      return json(res, 200, { ok: true, result });
    } catch (e) { return json(res, 500, { error: e.message }); }
  }

  if (p === '/api/updates/apply' && method === 'POST') {
    const body = await readBody(req);
    if (!body.skill) return json(res, 400, { error: '缺少 skill' });
    try {
      const result = await updater.applyUpdate(body.skill, { dryRun: !!body.dryRun });
      return json(res, 200, { ok: true, result });
    } catch (e) { return json(res, 400, { error: e.message }); }
  }

  if (p === '/api/history' && method === 'GET') {
    return json(res, 200, { ok: true, history: store.getUpdateHistory(url.searchParams.get('skill'), 30) });
  }

  if (p === '/api/translate' && method === 'POST') {
    const body = await readBody(req);
    if (!body.text) return json(res, 400, { error: '缺少 text' });
    const cfg = translator.getTranslationConfig();
    try {
      const result = await translator.translate(body.text, {
        online: !!cfg.enabled,
        onlineConfig: cfg,
      });
      return json(res, 200, { ok: true, ...result });
    } catch (e) {
      // 明确返回失败，让前端按"未翻译"处理，可重试；不静默塞入原文
      return json(res, 200, { ok: true, text: body.text, engine: 'failed', error: e.message });
    }
  }

  if (p === '/api/translate/config' && method === 'GET') {
    const cfg = translator.getTranslationConfig();
    return json(res, 200, { ok: true, config: { ...cfg, apiKey: cfg.apiKey ? '***已设置***' : '' } });
  }

  if (p === '/api/translate/config' && method === 'POST') {
    const body = await readBody(req);
    const patch = { ...body };
    if (patch.apiKey === '***已设置***') delete patch.apiKey;
    if (patch.apiKey === '__CLEAR__') patch.apiKey = '';
    let cfg;
    try { cfg = translator.setTranslationConfig(patch); }
    catch (err) { return json(res, 400, { error: err.message }); }
    return json(res, 200, { ok: true, config: { ...cfg, apiKey: cfg.apiKey ? '***已设置***' : '' } });
  }

  if (p === '/api/translate/probe' && method === 'GET') {
    const port = Number(url.searchParams.get('port') || 8080);
    return json(res, 200, { ok: true, ...await translator.probeLocal(port) });
  }

  if (p === '/api/translate/cache' && method === 'DELETE') {
    translator.clearTranslations();
    return json(res, 200, { ok: true });
  }

  return json(res, 404, { error: '未知接口' });
}

const assets = new Map([
  ['/', 'index.html'], ['/index.html', 'index.html'], ['/app.js', 'app.js'], ['/styles.css', 'styles.css'],
]);
const loopbackHosts = ['localhost', '127.0.0.1', '::1'];
if (!loopbackHosts.includes(HOST)) throw new Error('SkillDock 仅允许监听本机回环地址');

const server = http.createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Security-Policy', "default-src 'self'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; style-src 'self' 'unsafe-inline'");
  try {
    const port = req.socket.localPort;
    const hosts = ['localhost', '127.0.0.1', '[::1]'];
    const authorities = hosts.map(host => port === 80 ? host : `${host}:${port}`);
    const host = req.headers.host;
    if (!authorities.includes(host)) return json(res, 403, { error: '无效的本机地址' });
    const origin = `http://${host}`;
    if ((req.headers.origin && req.headers.origin !== origin) || req.headers['sec-fetch-site'] === 'cross-site') {
      return json(res, 403, { error: '只允许同源请求' });
    }
    if (!checkToken(req)) {
      res.setHeader('WWW-Authenticate', 'Basic realm="SkillDock", charset="UTF-8"');
      return json(res, 401, { error: '需要本机令牌' });
    }
    const url = new URL(req.url, origin);
    if (url.origin !== origin) return json(res, 403, { error: '只允许同源请求' });
    if (url.pathname.startsWith('/api/')) {
      if (req.method === 'POST' && req.headers['content-type']?.split(';')[0].trim() !== 'application/json') {
        return json(res, 415, { error: '需要 application/json' });
      }
      return await handleApi(req, res, url);
    }
    const file = assets.get(url.pathname);
    if (!file || !['GET', 'HEAD'].includes(req.method)) return json(res, 404, { error: '资源不存在' });
    const data = fs.readFileSync(path.join(ROOT, file));
    res.writeHead(200, { 'Content-Type': MIME[path.extname(file)], 'Cache-Control': 'no-cache' });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (e) {
    return json(res, e.status || 500, { error: e.message });
  }
});

const MAX_TRIES = 20;
server.on('listening', () => {
  const port = server.address().port;
  console.log(`SkillDock 运行于 http://${HOST === '::1' ? '[::1]' : HOST}:${port}`);
  console.log(`共享源: ${config.sharedSkillsDir}`);
  console.log(`元数据库: ${config.ownDb}`);
});
(function listen(port, attempt = 0) {
  server.once('error', err => {
    if (err.code === 'EADDRINUSE' && attempt < MAX_TRIES) {
      console.warn(`端口 ${port} 已占用，尝试 ${port + 1}`);
      listen(port + 1, attempt + 1);
    } else if (err.code === 'EADDRINUSE') {
      console.error(`端口耗尽，请设置 SKILLHUB_PORT`);
      process.exit(1);
    } else { console.error('启动失败:', err.message); process.exit(1); }
  });
  server.listen(port, HOST);
})(Number(PORT));
