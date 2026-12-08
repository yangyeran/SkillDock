'use strict';

const fs = require('node:fs');
const path = require('node:path');
const config = require('./config');

const HOME = config.home;

// 各平台配置文件与格式。dsp 本机未发现，保留占位以便后续接入。
const TARGETS = {
  workbuddy: { file: path.join(HOME, '.workbuddy', 'mcp.json'), format: 'json', key: 'mcpServers', label: 'WorkBuddy' },
  codebuddy: { file: path.join(HOME, '.codebuddy', 'mcp.json'), format: 'json', key: 'mcpServers', label: 'CodeBuddy' },
  gemini: { file: path.join(HOME, '.gemini', 'settings.json'), format: 'json', key: 'mcpServers', label: 'Gemini' },
  claude: { file: path.join(HOME, '.claude.json'), format: 'json', key: 'mcpServers', label: 'Claude' },
  codex: { file: path.join(HOME, '.codex', 'config.toml'), format: 'toml', key: 'mcp_servers', label: 'Codex' },
};

function object(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function readTarget(target) {
  let raw;
  try { raw = fs.readFileSync(target.file, 'utf8'); }
  catch (error) {
    if (error.code === 'ENOENT') return { raw: null, doc: {}, servers: {} };
    throw error;
  }
  let doc;
  try {
    doc = target.format === 'toml' ? parseToml(raw) : JSON.parse(raw.replace(/^\uFEFF/, ''));
  } catch (error) {
    if (target.format === 'json') throw new Error('JSON 配置格式有误，配置保留原样');
    throw error;
  }
  if (!object(doc) || (Object.hasOwn(doc, target.key) && !object(doc[target.key]))) {
    throw new Error('MCP 配置格式有误');
  }
  const servers = doc[target.key] || {};
  if (Object.values(servers).some(server => !object(server))) throw new Error('MCP 服务定义格式有误');
  return { raw, doc, servers };
}

// 用完整的 TOML 解析器验证变更前后的配置，保留用户原有的排版和注释。
function parseToml(raw) {
  const { spawnSync } = require('node:child_process');
  const script = 'import json,sys,tomllib; print(json.dumps(tomllib.loads(sys.stdin.buffer.read().decode("utf-8-sig")),allow_nan=False))';
  for (const executable of ['python', 'python3']) {
    const proc = spawnSync(executable, ['-I', '-c', script], {
      input: raw, encoding: 'utf8', windowsHide: true, timeout: 5000, maxBuffer: 8 * 1024 * 1024,
    });
    if (proc.error?.code === 'ENOENT' || proc.stderr?.includes('ModuleNotFoundError') || proc.status === 9009) continue;
    if (proc.error || proc.status !== 0) throw new Error('Codex TOML 解析失败，配置保留原样');
    return JSON.parse(proc.stdout);
  }
  throw new Error('读取 Codex TOML 需要 Python 3.11 或更高版本');
}

function transferConfig(cfg, from, to) {
  if (from.format !== 'toml' && to.format !== 'toml') return cfg;
  const { type, ...rest } = cfg;
  const supported = ['command', 'args', 'env'];
  if ((type !== undefined && type !== 'stdio') || !cfg.command || typeof cfg.command !== 'string' ||
      Object.keys(rest).some(key => !supported.includes(key)) ||
      (rest.args !== undefined && (!Array.isArray(rest.args) || !rest.args.every(arg => typeof arg === 'string'))) ||
      (rest.env !== undefined && (!object(rest.env) || !Object.values(rest.env).every(v => typeof v === 'string')))) {
    throw new Error('Codex 跨平台同步支持 stdio 的 command、args、env 字段。请在宿主内配置其他类型或字段。');
  }
  return rest;
}

function tomlKey(name) {
  return /^[A-Za-z0-9_-]+$/.test(name) ? name : JSON.stringify(name);
}

function appendToml(raw, name, cfg) {
  const header = 'mcp_servers.' + tomlKey(name);
  const lines = ['[' + header + ']', 'command = ' + JSON.stringify(cfg.command)];
  if (cfg.args) lines.push('args = ' + JSON.stringify(cfg.args));
  if (cfg.env) {
    lines.push('[' + header + '.env]');
    for (const [key, val] of Object.entries(cfg.env)) lines.push(tomlKey(key) + ' = ' + JSON.stringify(val));
  }
  return raw + (raw ? '\n\n' : '') + lines.join('\n') + '\n';
}

function removeToml(raw, name) {
  const quoted = [tomlKey(name), JSON.stringify(name), "'" + name + "'"];
  const prefixes = quoted.map(k => 'mcp_servers.' + k);
  let removing = false;
  return raw.match(/[^\n]*\n|[^\n]+$/g).filter(line => {
    const header = line.trim().match(/^\[([^\]]+)\]\s*(?:#.*)?$/);
    if (header) {
      removing = prefixes.some(key => header[1] === key || header[1].startsWith(key + '.'));
    } else if (line.trim().startsWith('[[')) {
      removing = false;
    }
    return !removing;
  }).join('');
}

function summary(cfg) {
  if (typeof cfg.command === 'string') return { command: path.basename(cfg.command) };
  return { type: typeof cfg.url === 'string' || typeof cfg.httpUrl === 'string' ? 'HTTP' : 'MCP' };
}

function discover() {
  const index = new Map();
  const files = [];
  for (const [platform, target] of Object.entries(TARGETS)) {
    const file = { platform, file: target.file, exists: fs.existsSync(target.file) };
    files.push(file);
    try {
      const { servers } = readTarget(target);
      file.count = Object.keys(servers).length;
      for (const [name, cfg] of Object.entries(servers)) {
        if (!index.has(name)) index.set(name, { name, platforms: {}, configs: {}, configuredIn: [], primaryConfig: platform, config: summary(cfg) });
        const entry = index.get(name);
        entry.platforms[platform] = true;
        entry.configs[platform] = summary(cfg);
        entry.configuredIn.push(platform);
      }
    } catch (error) {
      file.error = error instanceof SyntaxError ? 'JSON 配置格式有误' : error.message;
    }
  }
  const servers = Array.from(index.values()).sort((a, b) => a.name.localeCompare(b.name));
  return { servers, files, discoveredAt: Date.now() };
}

function targetFor(id) {
  if (!Object.hasOwn(TARGETS, id)) throw new Error('未知平台');
  return TARGETS[id];
}

function commitConfig(platform, target, raw, content) {
  const { randomUUID } = require('node:crypto');
  fs.mkdirSync(path.dirname(target.file), { recursive: true });
  const temporary = target.file + '.' + randomUUID() + '.tmp';
  try {
    let mode = 0o600;
    if (raw !== null) {
      if (fs.lstatSync(target.file).isSymbolicLink()) throw new Error('配置文件为符号链接，请在宿主内修改');
      mode = fs.statSync(target.file).mode & 0o777;
    }
    fs.writeFileSync(temporary, content, { flag: 'wx', mode });
    if (raw !== null) {
      if (fs.readFileSync(target.file, 'utf8') !== raw) throw new Error('配置文件已经变化，请刷新重试');
      const dir = path.join(path.dirname(config.ownDb), 'mcp-backups', platform);
      fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
      fs.writeFileSync(path.join(dir, Date.now() + '-' + randomUUID() + '.bak'), raw, { mode: 0o600, flag: 'wx' });
    } else if (fs.existsSync(target.file)) throw new Error('配置文件已经变化，请刷新重试');
    fs.renameSync(temporary, target.file);
  } finally {
    fs.rmSync(temporary, { force: true });
  }
}

function edit(name, platform, options, remove) {
  if (typeof name !== 'string' || !name) throw new Error('缺少 MCP 服务名');
  const target = targetFor(platform);
  const { raw, doc, servers } = readTarget(target);
  const present = Object.hasOwn(servers, name);
  if (remove !== present) {
    return { changed: false, action: present ? 'already-present' : raw === null ? 'file-absent' : 'already-absent', name, platform };
  }

  let cfg;
  if (remove) {
    delete servers[name];
  } else {
    const source = options.source || discover().servers.find(s => s.name === name)?.primaryConfig;
    if (!source) throw new Error('未找到 MCP 服务');
    const from = targetFor(source);
    const original = readTarget(from).servers;
    if (!Object.hasOwn(original, name)) throw new Error('来源平台没有该 MCP 服务');
    cfg = transferConfig(original[name], from, target);
    Object.defineProperty(servers, name, { value: cfg, enumerable: true, configurable: true });
  }
  doc[target.key] = servers;
  let content;
  if (target.format === 'toml') {
    content = remove ? removeToml(raw, name) : appendToml(raw || '', name, cfg);
    const actual = parseToml(content);
    if (!Object.keys(servers).length && !Object.hasOwn(actual, target.key)) delete doc[target.key];
    if (!require('node:util').isDeepStrictEqual(actual, doc)) throw new Error('TOML 配置完整性校验失败，请在宿主内编辑');
  } else {
    content = JSON.stringify(doc, null, 2) + '\n';
  }
  if (options.dryRun) return { changed: true, action: remove ? 'would-remove' : 'would-sync', name, platform };
  commitConfig(platform, target, raw, content);
  return { changed: true, action: remove ? 'removed' : 'synced', name, platform, file: target.file };
}

function sync(name, platform, options = {}) { return edit(name, platform, options, false); }
function unsync(name, platform, options = {}) { return edit(name, platform, options, true); }

function targets() {
  return Object.entries(TARGETS).map(([id, t]) => ({
    id, label: t.label, file: t.file.replace(/\\/g, '/'),
    exists: fs.existsSync(t.file), format: t.format,
  }));
}

module.exports = { discover, sync, unsync, targets, TARGETS };
