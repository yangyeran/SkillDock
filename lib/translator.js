'use strict';

const crypto = require('node:crypto');
const store = require('./store');

// 高频术语词典：覆盖本机用户级 skill 描述中的常见词。
// 定位是"看懂大意"，不是逐字精确翻译。
const DICT = {
  // 动作 / 触发
  use: '用于', using: '使用', uses: '使用', used: '使用', wants: '希望', want: '希望',
  need: '需要', needs: '需要', asks: '询问', ask: '询问', mentions: '提到', mention: '提到',
  whenever: '每当', when: '当', where: '当', before: '在…之前', after: '在…之后',
  create: '创建', creating: '创建', generate: '生成', build: '构建', make: '制作',
  find: '查找', read: '读取', write: '写入', edit: '编辑', extract: '提取', extracting: '提取',
  review: '审查', check: '检查', test: '测试', testing: '测试', analyze: '分析', analysis: '分析',
  implement: '实现', design: '设计', plan: '规划', report: '报告', track: '跟踪',
  recover: '恢复', capture: '捕获', detect: '检测', assess: '评估', understanding: '理解',
  walk: '引导', guide: '引导', convert: '转换', turn: '转为', publish: '发布',
  sharpen: '完善', refine: '优化', organize: '整理', manage: '管理',
  // 对象 / 领域
  user: '用户', skill: '技能', skills: '技能', file: '文件', files: '文件',
  code: '代码', data: '数据', web: '网页', site: '站点', content: '内容',
  security: '安全', engineering: '工程', interface: '接口', command: '命令',
  commands: '命令', cmd: '命令', cmds: '命令', cli: '命令行', 'command-line': '命令行',
  git: 'Git', repo: '仓库', repository: '仓库', agent: '代理', model: '模型',
  api: 'API', docs: '文档', document: '文档', session: '会话', conversation: '对话',
  workspace: '工作区', project: '项目', issue: '问题', tracker: '追踪器',
  workflow: '工作流', workflows: '工作流', task: '任务', tasks: '任务',
  spec: '规格', requirement: '需求', requirements: '需求', note: '笔记', notes: '笔记',
  diagram: '图表', diagrams: '图表', html: 'HTML', pdf: 'PDF', pdfs: 'PDF',
  spreadsheet: '电子表格', docx: 'Word 文档', video: '视频', audio: '音频',
  browser: '浏览器', extension: '扩展', network: '网络', database: '数据库',
  docker: 'Docker', kubernetes: 'Kubernetes', container: '容器', cloud: '云',
  firmware: '固件', binary: '二进制', malware: '恶意软件', credential: '凭证',
  credentials: '凭证', traffic: '流量', evidence: '证据', artifact: '制品',
  android: 'Android', apk: 'APK', ios: 'iOS', windows: 'Windows', linux: 'Linux',
  wireless: '无线', wifi: 'WiFi', handshake: '握手包', reverse: '逆向',
  // 修饰 / 限定
  authorized: '授权的', current: '当前的', existing: '现有的', new: '新的',
  local: '本地的', remote: '远程的', initial: '初始的', final: '最终的',
  entire: '整个', whole: '整个', multiple: '多个', single: '单个',
  related: '相关的', relevant: '相关的', available: '可用的', specific: '特定的',
  including: '包括', include: '包括', based: '基于', through: '通过',
  from: '从', into: '进入', via: '经由', with: '使用', without: '不使用',
  for: '用于', about: '关于', within: '在…内', across: '跨',
  and: '和', or: '或', but: '但', if: '如果', then: '那么',
  this: '该', that: '该', these: '这些', those: '那些',
  one: '一个', set: '一组', step: '步骤', steps: '步骤',
  more: '更多', most: '最多', other: '其他', another: '另一个',
  through: '通过', directly: '直接', only: '仅', also: '也',
  lab: '实验', research: '研究', assessment: '评估', review: '审查',
  best: '最佳', practices: '实践', standards: '规范', approach: '方法',
  process: '流程', state: '状态', sources: '来源', source: '来源',
  changes: '变更', change: '变更', results: '结果', result: '结果',
  questions: '问题', answer: '回答', copy: '副本', draft: '草稿',
  pages: '页面', image: '图像', icon: '图标', design: '设计',
  recovery: '恢复', debugging: '调试', testing: '测试',
  plan: '计划', spec: '规格', ticket: '工单', tickets: '工单',
  // 虚词与常见搭配
  a: '', an: '', the: '', of: '的', to: '到', in: '在', on: '在', at: '在',
  is: '是', are: '是', be: '是', been: '是', it: '它', its: '其',
  this: '该', that: '该', these: '这些', those: '那些',
  piece: '', set: '一组', kind: '种', types: '类型', type: '类型',
  relentless: '持续', interview: '追问', concept: '概念',
  relentless: '深入', interview: '访谈',
  credentials: '凭证', secret: '密钥', secrets: '密钥',
  provisioning: '配置', infrastructure: '基础设施',
  background: '后台', workers: '工作线程', worker: '工作线程',
  logic: '逻辑', manifest: '清单', based: '基于',
  metadata: '元数据', misconfig: '错误配置', escape: '逃逸',
  paths: '路径', path: '路径', cluster: '集群',
  rogue: '恶意', deauth: '解除认证', handshake: '握手',
  synthesis: '综合', discussed: '讨论的内容', just: '仅',
  no: '无', not: '不', here: '此处', there: '那里',
  steps: '步骤', step: '步骤', human: '人工', perform: '执行',
  setup: '设置', secrets: '密钥', key: '密钥', keys: '密钥',
  model: '模型', models: '模型', building: '构建',
  engineering: '工程', reverse: '逆向',
  finding: '发现', analyzing: '分析', editing: '编辑',
  writing: '编写', creating: '创建', running: '运行',
  content: '内容', state: '状态', sources: '来源',
};

// 词组优先替换：避免逐词翻译产生"a piece of work"这类碎片
const PHRASES = [
  [/architecture delta/gi, '架构变更图'],
  [/IT current-state/gi, 'IT 现状图'],
  [/branded architecture/gi, '品牌风格架构图'],
  [/state machine/gi, '状态机'],
  [/ER\/data model/gi, '实体关系图与数据模型'],
  [/dependency graph/gi, '依赖关系图'],
  [/user journey/gi, '用户旅程图'],
  [/service blueprint/gi, '服务蓝图'],
  [/sequence(?=,)/gi, '时序图'],
  [/flowchart/gi, '流程图'],
  [/swimlane/gi, '泳道图'],
  [/a piece of work/gi, '一项工作'],
  [/authorized /gi, '授权的'],
  [/security assessment/gi, '安全评估'],
  [/reverse engineering/gi, '逆向工程'],
  [/browser extensions?/gi, '浏览器扩展'],
  [/credential or traffic logic/gi, '凭证或流量逻辑'],
  [/issue tracker/gi, '问题追踪器'],
  [/command.line/gi, '命令行'],
  [/background workers?/gi, '后台工作线程'],
  [/container escape paths?/gi, '容器逃逸路径'],
  [/metadata SSRF/gi, '元数据 SSRF'],
  [/lab.only/gi, '仅实验环境'],
  [/Wi.Fi capture/gi, 'WiFi 抓包'],
  [/wants to/gi, '希望'],
  [/asks? (?:me |you )?to/gi, '要求'],
  [/based on/gi, '基于'],
  [/set of/gi, '一组'],
  [/turn .+ into/gi, '转换'],
  [/within this workspace/gi, '在当前工作区'],
  [/make sure/gi, '确保'],
  [/find and/gi, '查找并'],
];

// 句式模板：把常见英文开头转换为中文语序
const PATTERNS = [
  [/^Use for (?:authorized )?(.+)$/i, '用于$1'],
  [/^Use when (.+)$/i, '当$1时使用'],
  [/^Use whenever (.+)$/i, '每当$1时使用'],
  [/^Use (.+) to (.+)$/i, '使用$1来$2'],
  [/^When the user wants to (.+)$/i, '当用户希望$1时'],
  [/^When the user asks (.+)$/i, '当用户询问$1时'],
  [/^Generate (.+)$/i, '生成$1'],
  [/^Create (.+)$/i, '创建$1'],
  [/^Review (.+)$/i, '审查$1'],
  [/^Analyze (.+)$/i, '分析$1'],
  [/^Implement (.+)$/i, '实现$1'],
  [/^Turn (.+) into (.+)$/i, '把$1转为$2'],
  [/^Extract (.+)$/i, '提取$1'],
  [/^Find (.+)$/i, '查找$1'],
  [/^Manage (.+)$/i, '管理$1'],
  [/^A (.+) for (.+)$/i, '用于$2的$1'],
  [/^An (.+) for (.+)$/i, '用于$2的$1'],
];

function hash(text) {
  return crypto.createHash('sha256').update(String(text)).digest('hex').slice(0, 24);
}

function hasChinese(text) {
  return /[\u4e00-\u9fff]/.test(text);
}

// 离线词典翻译：逐词替换 + 常见句式转换。
// 目标是"看懂大意"：保留未识别的英文词，读者仍能结合上下文理解。
function translateOffline(text) {
  if (!text || !text.trim()) return text;
  if (hasChinese(text)) return text; // 已是中文，不处理

  let result = text;

  // 1) 词组先替换，避免被逐词拆散
  for (const [pattern, replacement] of PHRASES) {
    result = result.replace(pattern, replacement);
  }

  // 2) 句式模板
  for (const [pattern, replacement] of PATTERNS) {
    if (pattern.test(result)) {
      result = result.replace(pattern, replacement);
      break;
    }
  }

  // 3) 逐词替换
  result = result.replace(/[A-Za-z][A-Za-z0-9_-]*/g, (word) => {
    const lower = word.toLowerCase();
    const mapped = Object.hasOwn(DICT, lower) && DICT[lower];
    if (!mapped) return word;
    return mapped;
  });

  // 4) 清理：中文之间的空格、多余空格
  result = result.replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2');
  result = result.replace(/\s{2,}/g, ' ').trim();
  return hasChinese(result) ? result : text;
}

// 本地 HY-MT1.5 专用提示词（官方模板）
function hyPrompt(text) {
  return `将以下文本翻译为简体中文，注意只需要输出翻译后的结果，不要额外解释：\n${text}`;
}

async function translateOnline(text, config) {
  const { endpoint, apiKey, model, local } = config;
  validateEndpoint(endpoint, local);
  if (!endpoint) throw new Error('未配置翻译端点');
  if (!local && !apiKey) throw new Error('未配置翻译密钥');
  const url = endpoint.replace(/\/+$/, '') + '/chat/completions';
  const headers = { 'Content-Type': 'application/json' };
  if (apiKey) headers.Authorization = `Bearer ${apiKey}`;

  const systemContent = local
    ? '你是翻译引擎。只输出译文，不要解释，不要添加注释。'
    : '你是技术文档翻译器。把用户给的英文 skill 描述翻译成简体中文，保留技术术语（如 API、Git、Kubernetes），只输出译文，不要解释。';
  const userContent = local ? hyPrompt(text) : text;

  const response = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || (local ? 'hy-mt' : 'gpt-4o-mini'),
      messages: [
        { role: 'system', content: systemContent },
        { role: 'user', content: userContent },
      ],
      temperature: local ? 0.1 : 0.2,
      ...(local ? {} : { max_tokens: Math.max(1024, Math.ceil(text.length * 1.5)) }),
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(120000),
  });
  if (!response.ok) throw new Error(`翻译接口返回 ${response.status}`);
  const data = await response.json();
  let content = data.choices?.[0]?.message?.content;
  if (!content) throw new Error('翻译接口没有返回内容');
  content = String(content).trim();
  // 有些模型会把提示词回显，剥掉首行指令残留
  if (local && content.startsWith('将以下文本翻译')) {
    content = content.split('\n').slice(1).join('\n').trim();
  }
  if (!hasChinese(content)) throw new Error('模型未返回中文译文');
  return content;
}

async function translate(text, options = {}) {
  if (!text || !text.trim()) return { text, engine: 'none', cached: false };
  if (hasChinese(text)) return { text, engine: 'already-zh', cached: false };

  const cfg = options.onlineConfig || {};
  const engine = options.online ? (cfg.local ? 'local-hy-mt' : 'online') : 'offline-dict';
  const key = hash(JSON.stringify([engine, options.online ? cfg.endpoint : '', options.online ? cfg.model : '', text]));
  const cached = store.getTranslation(key);
  if (cached) return { text: cached.translated_text, engine: cached.engine, cached: true };

  let translated;
  if (options.online) {
    translated = await translateOnline(text, cfg);
  } else {
    translated = translateOffline(text);
  }
  store.saveTranslation(key, text, translated, engine);
  return { text: translated, engine, cached: false };
}

function getTranslationConfig() {
  return {
    endpoint: store.getSetting('translate.endpoint', ''),
    apiKey: store.getSetting('translate.apiKey', ''),
    model: store.getSetting('translate.model', ''),
    enabled: store.getSetting('translate.enabled', '0') === '1',
    local: store.getSetting('translate.local', '0') === '1',
  };
}

function validateEndpoint(endpoint, local) {
  let url;
  try { url = new URL(endpoint); } catch { throw new Error('请输入完整的翻译 API 地址'); }
  const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname);
  if (local && !loopback) throw new Error('本地模型端点必须使用回环地址');
  if (url.username || url.password || url.search || url.hash ||
      (url.protocol !== 'https:' && !(loopback && url.protocol === 'http:'))) {
    throw new Error('远程端点须使用 HTTPS，地址不能包含凭据、查询或片段');
  }
}

function setTranslationConfig(patch) {
  const saved = getTranslationConfig();
  const next = { ...saved, ...patch };
  if (next.endpoint || next.enabled) validateEndpoint(next.endpoint, next.local);
  if (saved.apiKey && saved.endpoint !== next.endpoint && patch.apiKey === undefined) {
    throw new Error('更换端点时请重新输入 API 密钥');
  }
  if (next.enabled && !next.local && !next.apiKey) throw new Error('请输入远程翻译服务的 API 密钥');
  if (patch.endpoint !== undefined) store.setSetting('translate.endpoint', patch.endpoint);
  if (patch.apiKey !== undefined) store.setSetting('translate.apiKey', patch.apiKey);
  if (patch.model !== undefined) store.setSetting('translate.model', patch.model);
  if (patch.enabled !== undefined) store.setSetting('translate.enabled', patch.enabled ? '1' : '0');
  if (patch.local !== undefined) store.setSetting('translate.local', patch.local ? '1' : '0');
  return getTranslationConfig();
}

// 本地模型服务状态探测
async function probeLocal(port = 8080) {
  const url = `http://127.0.0.1:${port}/v1/models`;
  try {
    const res = await fetch(url, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return { running: false, models: [], error: `HTTP ${res.status}` };
    const data = await res.json();
    return { running: true, models: (data.data || []).map(m => m.id) };
  } catch (e) {
    return { running: false, models: [], error: e.message };
  }
}

module.exports = { translate, translateOffline, translateOnline, getTranslationConfig, setTranslationConfig, probeLocal, clearTranslations: store.clearTranslations, hasChinese };
