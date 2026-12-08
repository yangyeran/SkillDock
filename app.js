const demoSkills = [
  {
    id: "sample-code-review",
    name: "示例·代码校验",
    symbol: "<>",
    color: "green",
    group: "代码质量",
    description: "在提交前检查改动的结构、边界与可维护性。",
    location: "演示路径 / code-review",
    indexSize: 1.4,
    fullSize: 12.8,
    lastUsed: 9,
    tags: ["校验", "提交前"]
  },
  {
    id: "sample-context-trim",
    name: "示例·上下文压缩",
    symbol: "⌁",
    color: "blue",
    group: "上下文",
    description: "整理长会话里的信息密度，保留可继续工作的状态。",
    location: "演示路径 / context-trim",
    indexSize: 1.8,
    fullSize: 10.2,
    lastUsed: 2,
    tags: ["上下文", "摘要"]
  },
  {
    id: "sample-reverse-lab",
    name: "示例·逆向实验",
    symbol: "⌘",
    color: "purple",
    group: "逆向分析",
    description: "把静态分析、包结构与运行时线索放进同一条工作流。",
    location: "演示路径 / reverse-lab",
    indexSize: 2.2,
    fullSize: 25.4,
    lastUsed: 18,
    tags: ["APK", "静态分析"]
  },
  {
    id: "sample-video-notes",
    name: "示例·视频整理",
    symbol: "▶",
    color: "rose",
    group: "视频工作流",
    description: "为视频素材建立可检索的段落、字幕与镜头索引。",
    location: "演示路径 / video-notes",
    indexSize: 1.6,
    fullSize: 18.9,
    lastUsed: 35,
    tags: ["字幕", "镜头"]
  },
  {
    id: "sample-web-research",
    name: "示例·资料检索",
    symbol: "⌕",
    color: "amber",
    group: "研究",
    description: "为外部资料建立来源记录、查询路径与待核实点。",
    location: "演示路径 / web-research",
    indexSize: 1.7,
    fullSize: 16.1,
    lastUsed: 6,
    tags: ["来源", "查询"]
  },
  {
    id: "sample-test-loop",
    name: "示例·回归测试",
    symbol: "✓",
    color: "green",
    group: "代码质量",
    description: "在改动之后执行最小验证闭环，保留失败上下文。",
    location: "演示路径 / test-loop",
    indexSize: 1.5,
    fullSize: 11.6,
    lastUsed: 13,
    tags: ["测试", "回归"]
  },
  {
    id: "sample-log-triage",
    name: "示例·日志分流",
    symbol: "≋",
    color: "blue",
    group: "代码质量",
    description: "从日志中抽取异常路径，辅助定位可复现的故障线索。",
    location: "演示路径 / log-triage",
    indexSize: 1.2,
    fullSize: 9.8,
    lastUsed: 21,
    tags: ["日志", "诊断"]
  },
  {
    id: "sample-dependency-map",
    name: "示例·依赖地图",
    symbol: "⌬",
    color: "purple",
    group: "上下文",
    description: "展示 Skill 之间的依赖关系，提醒按需加载的传递成本。",
    location: "演示路径 / dependency-map",
    indexSize: 1.3,
    fullSize: 14.5,
    lastUsed: 27,
    tags: ["依赖", "图谱"]
  },
  {
    id: "sample-apk-signature",
    name: "示例·包签名检查",
    symbol: "◈",
    color: "amber",
    group: "逆向分析",
    description: "提取包的签名线索并把结果回填到分析记录。",
    location: "演示路径 / apk-signature",
    indexSize: 1.1,
    fullSize: 13.7,
    lastUsed: 41,
    tags: ["签名", "包分析"]
  },
  {
    id: "sample-caption-sync",
    name: "示例·字幕校对",
    symbol: "Aa",
    color: "rose",
    group: "视频工作流",
    description: "在字幕文本与时间轴之间建立可回溯的校对记录。",
    location: "演示路径 / caption-sync",
    indexSize: 1.3,
    fullSize: 15.2,
    lastUsed: 30,
    tags: ["文本", "时间轴"]
  },
  {
    id: "sample-release-notes",
    name: "示例·发布说明",
    symbol: "✦",
    color: "green",
    group: "研究",
    description: "把变更、风险与验证结果整理成可交付的说明。",
    location: "演示路径 / release-notes",
    indexSize: 1.7,
    fullSize: 11.9,
    lastUsed: 17,
    tags: ["变更", "交付"]
  },
  {
    id: "sample-evidence-board",
    name: "示例·证据看板",
    symbol: "▦",
    color: "blue",
    group: "研究",
    description: "把待确认事实、来源和结论放进同一个检索面板。",
    location: "演示路径 / evidence-board",
    indexSize: 1.9,
    fullSize: 13.7,
    lastUsed: 24,
    tags: ["证据", "追踪"]
  }
];

const state = {
  skills: demoSkills,
  groups: [
    { name: "代码质量", color: "green" },
    { name: "上下文", color: "blue" },
    { name: "逆向分析", color: "purple" },
    { name: "视频工作流", color: "rose" },
    { name: "研究", color: "amber" }
  ],
  activeFilter: "全部",
  query: "",
  sort: "recent",
  loadedIds: new Set(),
  selectedId: null,
  indexOnly: true,
  bridge: false,
  scanTime: "",
  managedGroup: "",
  currentView: "overview",
  demoMode: true,
  sourceRoots: [],
  sourceFilter: "all",
  platformList: [],
  summary: null,
  translateOn: false,
  translations: new Map(),
  mcpServers: [],
  mcpGroups: [],
  mcpPlatforms: [],
  mcpSummary: null,
  mcpLoaded: false,
  mcpTargets: [],
  mcpFiles: [],
  mcpPending: [],
  skillUsage: null,
  skillUsageStats: null,
  platformUsage: null
};

const elements = {
  skillList: document.querySelector("#skill-list"),
  emptyState: document.querySelector("#empty-state"),
  filterTabs: document.querySelector("#filter-tabs"),
  loadedList: document.querySelector("#loaded-list"),
  drawer: document.querySelector("#detail-drawer"),
  drawerContent: document.querySelector("#drawer-content"),
  drawerBackdrop: document.querySelector("#drawer-backdrop"),
  groupModal: document.querySelector("#group-modal"),
  modalBackdrop: document.querySelector("#modal-backdrop"),
  toast: document.querySelector("#toast"),
  toastMessage: document.querySelector("#toast-message"),
  search: document.querySelector("#skill-search"),
  sort: document.querySelector("#sort-select"),
  sourceChipLabel: document.querySelector("#source-chip-label"),
  lastScanLabel: document.querySelector("#last-scan-label"),
  breadcrumb: document.querySelector("#breadcrumb-current"),
  headingEyebrow: document.querySelector("#overview-heading .eyebrow"),
  headingTitle: document.querySelector("#overview-heading h2"),
  headingCopy: document.querySelector("#overview-heading .heading-copy"),
  catalogDescription: document.querySelector("#catalog-description"),
  navTotalCount: document.querySelector("#nav-total-count"),
  navGroupCount: document.querySelector("#nav-group-count"),
  metricTotal: document.querySelector("#metric-total"),
  metricLoaded: document.querySelector("#metric-loaded"),
  metricLoadedNote: document.querySelector("#metric-loaded-note"),
  metricIndexSize: document.querySelector("#metric-index-size"),
  metricFullSizeNote: document.querySelector("#metric-full-size-note"),
  metricGroups: document.querySelector("#metric-groups"),
  contextUsageValue: document.querySelector("#context-usage-value"),
  contextUsageBar: document.querySelector("#context-usage-bar"),
  contextUsageNote: document.querySelector("#context-usage-note"),
  loadedCountLabel: document.querySelector("#loaded-count-label"),
  indexModeSwitch: document.querySelector("#index-mode-switch"),
  sourceTabs: document.querySelector("#source-tabs"),
  checkUpdatesButton: document.querySelector("#check-updates-button"),
  updatesModal: document.querySelector("#updates-modal"),
  updatesBackdrop: document.querySelector("#updates-backdrop"),
  updatesContent: document.querySelector("#updates-content"),
  sourceCountAll: document.querySelector("#source-count-all"),
  sourceCountRepo: document.querySelector("#source-count-repo"),
  sourceCountLocal: document.querySelector("#source-count-local"),
  translateButton: document.querySelector("#translate-button"),
  translateLabel: document.querySelector("#translate-label")
};

let totalIndexSize = 0;
let totalFullSize = 0;
let toastTimer;
const groupConfigKey = "skilldock.group-config.v1";

function roundOne(value) {
  return Math.round(value * 10) / 10;
}

function recalculateTotals() {
  totalIndexSize = roundOne(state.skills.reduce((total, skill) => total + skill.indexSize, 0));
  totalFullSize = roundOne(state.skills.reduce((total, skill) => total + skill.fullSize, 0));
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function getGroup(name) {
  return state.groups.find((group) => group.name === name) || { name, color: "blue" };
}

function loadGroupConfig() {
  try {
    const raw = localStorage.getItem(groupConfigKey);
    if (!raw) return { groups: [], assignments: {} };
    const parsed = JSON.parse(raw);
    return {
      groups: Array.isArray(parsed.groups) ? parsed.groups : [],
      assignments: parsed.assignments && typeof parsed.assignments === "object" ? parsed.assignments : {}
    };
  } catch {
    return { groups: [], assignments: {} };
  }
}

function saveGroupConfig() {
  try {
    const assignments = Object.fromEntries(state.skills.map((skill) => [skill.id, skill.group]));
    localStorage.setItem(groupConfigKey, JSON.stringify({ groups: state.groups, assignments }));
  } catch {
    // The page remains usable when local storage is unavailable.
  }
}

function applySavedGrouping() {
  const saved = loadGroupConfig();
  const savedGroups = saved.groups.filter((group) => group && typeof group.name === "string" && group.name.trim());
  state.groups = savedGroups.length ? savedGroups : [{ name: "未分组", color: "blue" }];
  const knownGroups = new Set(state.groups.map((group) => group.name));
  state.skills.forEach((skill) => {
    const assignedGroup = saved.assignments[skill.id];
    skill.group = knownGroups.has(assignedGroup) ? assignedGroup : "未分组";
  });
  if (!knownGroups.has("未分组")) state.groups.push({ name: "未分组", color: "blue" });
}

function getVisibleSkills() {
  const normalizedQuery = state.query.trim().toLowerCase();
  const filtered = state.skills.filter((skill) => {
    const matchesGroup = state.activeFilter === "全部" || skill.group === state.activeFilter;
    if (!matchesGroup) return false;
    const kind = skill.kind || (skill.upstreamRepo ? "repo" : "local");
    if (state.sourceFilter !== "all" && kind !== state.sourceFilter) return false;
    if (!normalizedQuery) return true;
    return [skill.name, skill.description, state.translateOn ? state.translations.get(skill.description)?.text : "", skill.location, skill.fullPath, skill.group, ...skill.tags]
      .join(" ")
      .toLowerCase()
      .includes(normalizedQuery);
  });

  return filtered.sort((left, right) => {
    if (state.sort === "name") return left.name.localeCompare(right.name, "zh-CN");
    if (state.sort === "size") return left.indexSize - right.indexSize;
    return (left.lastUsed ?? Number.MAX_SAFE_INTEGER) - (right.lastUsed ?? Number.MAX_SAFE_INTEGER);
  });
}

function descriptionHtml(skill) {
  const original = skill.description || "";
  const result = state.translateOn && state.translations.get(original);
  if (!result || result.text === original) return escapeHtml(original);
  const badge = result.engine === "offline-dict" ? "离线词释" : "中文译文";
  return `${escapeHtml(result.text)} <span class="translated-mark">${badge}</span>`;
}

let translationJob;

async function fetchTranslations() {
  translationJob?.abort();
  const job = new AbortController();
  translationJob = job;
  const targets = [...new Set(state.skills.map(s => s.description).filter(Boolean))]
    .filter(text => !state.translations.has(text));
  let failed = 0;
  let lastError = "";
  // 本地模型逐条处理。关闭翻译或修改设置会取消这轮请求。
  for (const [index, text] of targets.entries()) {
    if (job.signal.aborted) return;
    elements.translateLabel.textContent = `翻译中 ${index + 1}/${targets.length}`;
    try {
      const result = await apiPost("/api/translate", { text }, { signal: job.signal });
      if (job.signal.aborted) return;
      if (result.text) state.translations.set(text, result);
      for (const skill of state.skills.filter(s => s.description === text)) {
        const card = elements.skillList.querySelector(`[data-skill-id="${CSS.escape(skill.id)}"] .skill-card-description`);
        if (card) card.innerHTML = descriptionHtml(skill);
        if (state.selectedId === skill.id) {
          const detail = elements.drawerContent.querySelector(".drawer-description");
          if (detail) detail.innerHTML = descriptionHtml(skill);
        }
      }
    } catch (error) {
      if (job.signal.aborted) return;
      failed += 1;
      lastError = error.message;
    }
  }
  elements.translateLabel.textContent = "关闭翻译";
  if (state.query) renderSkillList();
  if (failed) showToast(`${failed} 条翻译失败 · ${lastError}`);
}

function setTranslationDisplay(enabled) {
  translationJob?.abort();
  state.translateOn = enabled;
  elements.translateButton.setAttribute("aria-pressed", String(enabled));
  elements.translateButton.classList.toggle("is-active", enabled);
  elements.translateLabel.textContent = enabled ? "关闭翻译" : "翻译描述";
  renderSkillList();
  if (state.selectedId) renderDrawerAfterChange();
  if (enabled) void fetchTranslations();
}

function toggleTranslate() {
  if (!state.bridge) { showToast("翻译需要本机 SkillDock 服务，请通过 start.cmd 打开"); return; }
  setTranslationDisplay(!state.translateOn);
}

function resetTranslationDisplay() {
  state.translations.clear();
  setTranslationDisplay(false);
}

function sourceBadge(skill) {
  const kind = skill.kind || (skill.upstreamRepo ? "repo" : "local");
  if (kind === "repo") {
    const repo = escapeHtml(skill.upstreamRepo || "开源仓库");
    return `<span class="source-badge is-repo" title="${repo}">开源</span>`;
  }
  return '<span class="source-badge is-local">自建</span>';
}

function renderSourceTabs() {
  const counts = state.skills.reduce((acc, s) => {
    const kind = s.kind || (s.upstreamRepo ? "repo" : "local");
    acc[kind] = (acc[kind] || 0) + 1;
    return acc;
  }, {});
  elements.sourceCountAll.textContent = state.skills.length;
  elements.sourceCountRepo.textContent = counts.repo || 0;
  elements.sourceCountLocal.textContent = counts.local || 0;
  elements.sourceTabs.querySelectorAll(".source-tab").forEach((tab) => {
    const on = tab.dataset.source === state.sourceFilter;
    tab.classList.toggle("is-active", on);
    tab.setAttribute("aria-selected", String(on));
  });
}

function renderFilterTabs() {
  const allCount = state.skills.length;
  const tabs = [{ name: "全部", count: allCount, color: "" }, ...state.groups.map((group) => ({
    name: group.name,
    count: state.skills.filter((skill) => skill.group === group.name).length,
    color: group.color
  }))];

  elements.filterTabs.innerHTML = tabs.map((tab) => `
    <button class="filter-tab ${state.activeFilter === tab.name ? "is-active" : ""}" data-filter="${escapeHtml(tab.name)}" role="tab" aria-selected="${state.activeFilter === tab.name}">
      ${tab.name === "全部" ? "" : '<span class="group-folder" aria-hidden="true"><i></i></span>'}
      ${escapeHtml(tab.name)} <span class="filter-tab-count">${tab.count}</span>
    </button>
  `).join("");
}

async function loadPlatformUsage() {
  try {
    const res = await fetch("/api/usage/platforms", { cache: "no-store" });
    const data = await res.json();
    if (!data.ok) return;
    state.platformUsage = data;
    const inIndexCalls = (data.workbuddySkills || []).filter(s => s.inIndex).reduce((a, s) => a + s.count, 0);
    const inIndexCount = (data.workbuddySkills || []).filter(s => s.inIndex).length;
    const label = document.querySelector("#usage-chip-label");
    if (label) label.textContent = `索引 Skill 已用 ${inIndexCount} 个 / ${inIndexCalls} 次`;
    renderUsagePopover();
  } catch (_) {}
}

function renderUsagePopover() {
  const pop = document.querySelector("#usage-popover");
  if (!pop || !state.platformUsage) return;
  const d = state.platformUsage;
  const skills = d.workbuddySkills || [];
  const inIndex = skills.filter(s => s.inIndex);
  const outIndex = skills.filter(s => !s.inIndex);

  pop.innerHTML = `
    <div class="usage-pop-head"><strong>Skill 使用记录</strong><span>WorkBuddy</span></div>
    <div class="usage-pop-section">
      <div class="usage-pop-heading">本插件索引内 · 被调用 ${inIndex.length} 个</div>
      ${inIndex.length ? `<div class="usage-pop-list">
        ${inIndex.map(s => `
          <div class="usage-skill-row is-indexed">
            <span>${escapeHtml(s.name)}</span>
            <b>${s.count} 次</b>
          </div>`).join("")}
      </div>` : '<p class="usage-pop-note">索引内暂无 Skill 调用记录</p>'}
    </div>
    ${outIndex.length ? `<div class="usage-pop-section">
      <div class="usage-pop-heading">非本插件索引 · ${outIndex.length} 个</div>
      <div class="usage-pop-list">
        ${outIndex.map(s => `
          <div class="usage-skill-row">
            <span>${escapeHtml(s.name)}</span>
            <b>${s.count} 次</b>
          </div>`).join("")}
      </div>
    </div>` : ""}
    <div class="usage-pop-foot">扫描 ${d.stats ? d.stats.files : 0} 个 trace · ${new Date(d.collectedAt).toLocaleTimeString('zh-CN')}</div>
  `;
}

function usageBadge(skill) {
  if (skill.duplicateName) return "";
  const u = state.skillUsage?.[skill.name];
  if (!u || !u.count) return "";
  const date = u.lastUsed ? new Date(u.lastUsed).toLocaleString('zh-CN') : '未知';
  const tip = `被 AI 调用 ${u.count} 次\n最近使用：${date}\n涉及会话：${u.traceCount} 个\n平均加载耗时：${u.avgDuration} ms`;
  return `<span class="usage-badge" title="${escapeHtml(tip)}">用过 ${u.count} 次</span>`;
}

async function loadSkillUsage() {
  try {
    const res = await fetch("/api/skill/usage", { cache: "no-store" });
    const data = await res.json();
    if (!data.ok) return;
    state.skillUsage = {};
    for (const item of data.indexed) {
      if (item.used) state.skillUsage[item.name] = item;
    }
    state.skillUsageStats = data.stats;
    renderSkillList();
  } catch (_) {}
}

function renderSkillSource(skill) {
  if (!skill.duplicateName || !skill.fullPath) return "";
  return `<span class="skill-source-path">${escapeHtml(skill.fullPath)}</span>`;
}

function renderSkillList() {
  const skills = getVisibleSkills();
  elements.skillList.innerHTML = skills.map((skill) => {
    const group = getGroup(skill.group);
    const isLoaded = state.loadedIds.has(skill.id);
    return `
      <article class="skill-card ${isLoaded ? "is-loaded" : ""}" draggable="true" data-skill-id="${escapeHtml(skill.id)}">
        <div class="skill-card-top">
          <span class="skill-symbol ${escapeHtml(skill.color)}">${escapeHtml(skill.symbol)}</span>
          <span class="skill-status ${isLoaded ? "is-loaded" : ""}"><span class="status-dot"></span>${isLoaded ? "已选择" : "未选择"}</span>
        </div>
        <div class="skill-card-title-row"><h4>${escapeHtml(skill.name)}</h4>${sourceBadge(skill)}${usageBadge(skill)}</div>
        ${renderSkillSource(skill)}
        <p class="skill-card-description">${descriptionHtml(skill)}</p>
        <div class="skill-card-meta"><span>${escapeHtml(skill.rootLabel || skill.location)}</span><span class="meta-separator">·</span><span>索引 ${skill.indexSize.toFixed(1)} KB</span>${skill.duplicateName ? '<span class="dup-mark" title="同名 Skill 来自不同目录">同名来源</span>' : ""}</div>
        <div class="skill-card-footer">
          <span class="group-tag ${escapeHtml(group.color)}">${escapeHtml(skill.group)}</span>
          <button class="detail-button" type="button" data-open-skill="${escapeHtml(skill.id)}">查看详情</button>
        </div>
      </article>
    `;
  }).join("");

  elements.emptyState.classList.toggle("is-hidden", skills.length !== 0);
  elements.skillList.classList.toggle("is-hidden", skills.length === 0);
}

function renderLoadedList() {
  const loadedSkills = state.skills.filter((skill) => state.loadedIds.has(skill.id));
  elements.loadedList.innerHTML = loadedSkills.length === 0
    ? '<p class="loaded-empty">计划为空。点击“选择 Skill”添加条目。</p>'
    : loadedSkills.map((skill) => `
      <div class="loaded-item">
        <span class="loaded-item-symbol">${escapeHtml(skill.symbol)}</span>
        <div class="loaded-item-text"><strong>${escapeHtml(skill.name)}</strong>${renderSkillSource(skill)}<span>${skill.fullSize.toFixed(1)} KB 完整内容</span></div>
        <button class="unload-button" type="button" data-unload-skill="${escapeHtml(skill.id)}" aria-label="卸载 ${escapeHtml(skill.duplicateName ? `${skill.name} · ${skill.fullPath}` : skill.name)}">×</button>
      </div>
    `).join("");
  elements.loadedCountLabel.textContent = `${loadedSkills.length} 个`;
}

function calculateUsage() {
  const loadedSkills = state.skills.filter((skill) => state.loadedIds.has(skill.id));
  const extra = state.indexOnly
    ? loadedSkills.reduce((total, skill) => total + (skill.fullSize - skill.indexSize), 0)
    : loadedSkills.reduce((total, skill) => total + skill.fullSize, 0);
  return roundOne((state.indexOnly ? totalIndexSize : 0) + extra);
}

function renderMetrics() {
  const loadedCount = state.loadedIds.size;
  const usage = calculateUsage();
  const percentage = Math.min(100, Math.round((usage / 64) * 100));
  const loadedPercentage = state.skills.length === 0 ? 0 : Math.round((loadedCount / state.skills.length) * 100);
  elements.metricTotal.textContent = state.skills.length;
  elements.metricLoaded.textContent = loadedCount;
  elements.metricLoadedNote.textContent = `占当前索引的 ${loadedPercentage}%`;
  elements.metricIndexSize.innerHTML = `${totalIndexSize.toFixed(1)}<span> KB</span>`;
  elements.metricFullSizeNote.textContent = `完整内容预计 ${totalFullSize.toFixed(1)} KB`;
  elements.metricGroups.textContent = state.groups.length;
  elements.navTotalCount.textContent = state.skills.length;
  elements.navGroupCount.textContent = state.groups.length;
  elements.contextUsageValue.textContent = `${usage.toFixed(1)} KB`;
  elements.contextUsageBar.style.width = `${percentage}%`;
  elements.contextUsageNote.textContent = usage <= 64
    ? `还有 ${(64 - usage).toFixed(1)} KB 可用于 Skill 索引`
    : `已超过预算 ${(usage - 64).toFixed(1)} KB`;
}

async function loadMcp(force = false) {
  if (state.mcpLoaded && !force) return;
  try {
    const [discoverRes, overviewRes] = await Promise.all([
      fetch("/api/mcp/discover", { cache: "no-store" }),
      fetch("/api/mcp/overview", { cache: "no-store" }),
    ]);
    const discovered = await discoverRes.json();
    const overview = await overviewRes.json();
    if (!discovered.ok || !overview.ok) throw new Error(discovered.error || overview.error || "读取 MCP 配置失败");

    // 用配置文件发现结果为主，cc-switch 元数据用于分组/备注
    const metaMap = new Map((overview.servers || []).map(s => [s.id, s]));
    state.mcpServers = (discovered.servers || []).map(s => {
      const meta = metaMap.get(s.name) || {};
      return {
        ...s,
        id: s.name,
        groupId: meta.groupId || 1,
        group: meta.group || "未分组",
        note: meta.note || "",
        configSummary: (s.configuredIn || []).map(id => (discovered.targets || []).find(t => t.id === id)?.label || id).join(" · "),
      };
    });
    state.mcpGroups = overview.groups || [];
    state.mcpTargets = discovered.targets || [];
    state.mcpFiles = discovered.files || [];
    state.mcpSummary = {
      total: state.mcpServers.length,
      sources: state.mcpFiles.filter(f => f.exists).length,
    };
    state.mcpLoaded = true;
    renderMcp();
    return true;
  } catch (e) {
    document.querySelector("#mcp-matrix").innerHTML = `<div class="empty-state"><p>加载失败：${escapeHtml(e.message)}</p></div>`;
    return false;
  }
}

function renderMcp() {
  const matrix = document.querySelector("#mcp-matrix");
  if (!matrix) return;
  const s = state.mcpSummary || {};
  const chip = document.querySelector("#mcp-summary-text");
  if (chip) chip.textContent = `${s.total || 0} 个 · ${s.sources || 0} 份配置`;
  const nav = document.querySelector("#nav-mcp-count");
  if (nav) nav.textContent = state.mcpServers.length;

  const targets = state.mcpTargets;
  const servers = state.mcpServers;
  const sourceSel = document.querySelector("#mcp-source-select");
  const prevSource = sourceSel.value;

  // 来源平台下拉：优先保留上次选择，否则选配置最多的平台
  sourceSel.innerHTML = targets.map(t => {
    const count = servers.filter(srv => (srv.configuredIn || []).includes(t.id)).length;
    return `<option value="${escapeHtml(t.id)}">${escapeHtml(t.label)} · ${count} 个</option>`;
  }).join("");
  if (prevSource && targets.some(t => t.id === prevSource)) sourceSel.value = prevSource;
  else {
    const best = targets.slice().sort((a, b) =>
      servers.filter(s => (s.configuredIn || []).includes(b.id)).length -
      servers.filter(s => (s.configuredIn || []).includes(a.id)).length)[0];
    if (best) sourceSel.value = best.id;
  }

  const errors = state.mcpFiles.filter(f => f.error);
  const warnings = errors.map(f => `<p class="mcp-hint" role="status">${escapeHtml(f.platform)} · ${escapeHtml(f.error)}</p>`).join("");
  if (servers.length === 0) {
    matrix.innerHTML = warnings + '<div class="empty-state"><p>已读取的配置中没有 MCP 服务</p></div>';
    renderMcpApplyBar();
    return;
  }

  // 矩阵：行=server，列=平台。已配置=实心标记，未配置=可点空格
  matrix.innerHTML = warnings + `
    <table class="mcp-table">
      <thead><tr><th class="mcp-name-col">MCP</th>${targets.map(t => `<th>${escapeHtml(t.label)}</th>`).join("")}</tr></thead>
      <tbody>
        ${servers.map(srv => {
          const configured = srv.configuredIn || [];
          return `<tr data-mcp-row="${escapeHtml(srv.name)}">
            <td class="mcp-name-cell"><strong>${escapeHtml(srv.name)}</strong><small>${escapeHtml(srv.configSummary)}</small></td>
            ${targets.map(t => {
              const has = configured.includes(t.id);
              const pending = state.mcpPending.find(p => p.name === srv.name && p.platform === t.id);
              const classes = ['mcp-cell', has ? 'is-on' : 'is-off'];
              if (pending) classes.push(pending.action === 'remove' ? 'pending-remove' : 'pending-add');
              const mark = pending
                ? (pending.action === 'remove' ? '−' : '+')
                : (has ? '✓' : '+');
              const invalid = errors.some(f => f.platform === t.id);
              return `<td class="${classes.join(' ')}"><button type="button" class="mcp-select" ${invalid ? "disabled" : ""}
                data-name="${escapeHtml(srv.name)}" data-platform="${escapeHtml(t.id)}" data-has="${has}"
                aria-label="${escapeHtml(srv.name)} · ${escapeHtml(t.label)} · ${has ? '移除' : '添加'}" aria-pressed="${!!pending}"
                title="${pending ? '已选择 · 再点取消' : has ? '点击选择移除' : '点击选择添加'}">
                <span class="mcp-mark">${mark}</span>
              </button></td>`;
            }).join("")}
          </tr>`;
        }).join("")}
      </tbody>
    </table>
    <p class="mcp-hint">点击格子先选择，最后点"应用更改"才写文件 · ✓ 已配置 · + 未配置 · 写前自动备份</p>
  `;

  matrix.querySelectorAll("[data-platform]").forEach(cell => cell.addEventListener("click", () => {
    const name = cell.dataset.name;
    const platform = cell.dataset.platform;
    const has = cell.dataset.has === "true";
    const idx = state.mcpPending.findIndex(p => p.name === name && p.platform === platform);
    if (idx >= 0) {
      state.mcpPending.splice(idx, 1);
    } else if (has) {
      state.mcpPending.push({ name, platform, action: 'remove' });
    } else {
      const source = sourceSel.value;
      if (!source) { showToast("请先选择来源平台"); return; }
      if (!state.mcpServers.find(s => s.name === name)?.configuredIn?.includes(source)) {
        showToast(`来源平台 ${source} 没有 ${name} 的定义，请换一个来源`);
        return;
      }
      state.mcpPending.push({ name, platform, action: 'add', source });
    }
    renderMcp();
  }));

  renderMcpApplyBar();
}

function renderMcpApplyBar() {
  const bar = document.querySelector("#mcp-apply-bar");
  if (!bar) return;
  const pending = state.mcpPending;
  bar.hidden = pending.length === 0;
  const adds = pending.filter(p => p.action === 'add').length;
  const removes = pending.length - adds;
  document.querySelector("#mcp-apply-summary").textContent =
    `已选择 ${pending.length} 项 · 添加 ${adds} · 移除 ${removes}`;
}

async function applyMcpPending() {
  const pending = state.mcpPending.slice();
  if (!pending.length) return;
  const adds = pending.filter(p => p.action === 'add').length;
  const removes = pending.length - adds;
  openUpdatesModal("确认应用更改", `
    <p class="modal-copy">即将添加 ${adds} 项、移除 ${removes} 项。每项写入前都会备份目标配置文件。</p>
    <div class="updates-list">
      ${pending.map(p => `<div class="update-row"><span>${escapeHtml(p.name)}<small>${escapeHtml(p.platform)}</small></span><code>${p.action === 'add' ? '添加' : '移除'}</code></div>`).join("")}
    </div>
    <div class="modal-actions">
      <button class="secondary-button" id="mcp-apply-cancel" type="button">再想想</button>
      <button class="primary-button" id="mcp-apply-confirm" type="button">确认应用</button>
    </div>
  `);
  document.querySelector("#mcp-apply-cancel").addEventListener("click", closeUpdatesModal);
  document.querySelector("#mcp-apply-confirm").addEventListener("click", async () => {
    closeUpdatesModal();
    let ok = 0;
    const failures = [];
    for (const p of pending) {
      try {
        await apiPost(p.action === 'add' ? '/api/mcp/sync' : '/api/mcp/unsync', {
          name: p.name, platform: p.platform, source: p.source,
        });
        ok += 1;
      } catch (error) { failures.push({ ...p, error: error.message }); }
    }
    state.mcpPending = failures;
    state.mcpLoaded = false;
    await loadMcp(true);
    if (failures.length) {
      openUpdatesModal("部分更改未完成", `<p class="modal-copy">成功 ${ok} 项，以下操作可重试。</p>${failures.map(p => `<div class="update-row"><span>${escapeHtml(p.name)} · ${escapeHtml(p.platform)}</span><small>${escapeHtml(p.error)}</small></div>`).join("")}`);
    } else showToast(`已应用 ${ok} 项更改`);
  });
}

function renderViewCopy() {
  const view = state.currentView;
  const pages = {
    overview: ["总览", "查看索引来源、扫描记录和计划统计。"],
    all: ["全部 Skill", "搜索索引条目，查看详情、调整归属或加入计划。"],
    groups: ["分组", "选择分组查看成员。点击成员可更改归属。"],
    context: ["上下文计划", "此清单保存在当前页面。宿主会话尚未接入，容量为估算值。"],
    mcp: ["MCP 服务器", "统一管理各平台的 MCP 服务配置，分组与备注保存在本地。"]
  };
  const [title, description] = pages[view];
  elements.breadcrumb.textContent = elements.headingTitle.textContent = title;
  elements.headingEyebrow.textContent = "SkillDock";
  elements.headingCopy.textContent = description;
  const mode = state.bridge ? "实时扫描" : state.demoMode ? "演示数据" : "索引快照";
  elements.catalogDescription.textContent = mode + " · 拖动卡片到分组标签即可更改归属";
  document.querySelector("#index-status-title").textContent = mode;
  document.querySelector(".metric-grid").hidden = view !== "overview";
  document.querySelector("#scan-report").hidden = view !== "overview";
  document.querySelector("#scan-button").hidden = view !== "overview";
  document.querySelector("#groups-page").hidden = view !== "groups";
  document.querySelector("#mcp-page").hidden = view !== "mcp";
  document.querySelector(".workspace-grid").hidden = !["all", "context"].includes(view);
  document.querySelector(".catalog-column").hidden = view !== "all";
  document.querySelector(".context-column").hidden = view !== "context";
  if (view === "mcp") loadMcp();
  document.querySelectorAll(".nav-item").forEach(item => {
    const active = item.dataset.view === view;
    item.classList.toggle("is-active", active);
    if (active) item.setAttribute("aria-current", "page");
    else item.removeAttribute("aria-current");
  });
  const values = [
    ["数据来源", mode], ["索引生成时间", state.scanTime ? new Date(state.scanTime).toLocaleString() : "无扫描记录"],
    ["扫描入口", state.sourceRoots.map(root => root.input).join(" · ") || "演示目录"],
    ["宿主会话", "尚未接入"]
  ];
  document.querySelector("#report-values").innerHTML = values.map(([key, value]) =>
    `<div><dt>${key}</dt><dd>${escapeHtml(value)}</dd></div>`).join("");
  if (view === "groups") renderGroupPage();
}

function renderGroupPage() {
  if (!state.groups.some(g => g.name === state.managedGroup)) state.managedGroup = state.groups[0]?.name || "";
  document.querySelector("#manage-tabs").innerHTML = state.groups.map(g =>
    `<button class="filter-tab ${state.managedGroup === g.name ? "is-active" : ""}" data-manage="${escapeHtml(g.name)}">${escapeHtml(g.name)}</button>`).join("");
  const members = state.skills.filter(skill => skill.group === state.managedGroup);
  document.querySelector("#member-count").textContent = state.managedGroup + " · " + members.length + " 个成员";
  document.querySelector("#group-members").innerHTML = members.map(skill =>
    `<button class="member-button" type="button" data-member="${escapeHtml(skill.id)}">${escapeHtml(skill.name)}${renderSkillSource(skill)}</button>`).join("") || "<p>分组暂无成员。从目录打开一个 Skill，在详情中选择此分组。</p>";
}

function renderSwitch(button, isOn) {
  button.classList.toggle("is-on", isOn);
  button.setAttribute("aria-checked", String(isOn));
}

function render() {
  recalculateTotals();
  renderSourceTabs();
  renderFilterTabs();
  renderSkillList();
  renderLoadedList();
  renderMetrics();
  renderSwitch(elements.indexModeSwitch, state.indexOnly);

  renderViewCopy();
}

function symbolForSkill(name, index) {
  const first = String(name || "?").trim().charAt(0);
  if (/^[a-z0-9]$/i.test(first)) return first.toUpperCase();
  return ["⌘", "◈", "✦", "≋", "▦"][index % 5];
}

function mapManifestSkill(entry, index) {
  const summarySize = Math.max(0.1, roundOne(Number(entry.summaryBytes || 0) / 1024));
  const contentSize = Math.max(summarySize, roundOne(Number(entry.contentBytes || 0) / 1024));
  return {
    id: entry.id,
    name: entry.name || entry.relativeDirectory || `Skill ${index + 1}`,
    symbol: symbolForSkill(entry.name, index),
    color: ["green", "blue", "amber", "purple", "rose"][index % 5],
    group: entry.group || "未分组",
    description: entry.description || "这个 Skill 没有提供描述。",
    location: [entry.rootLabel, entry.relativeDirectory].filter(Boolean).join(" / ") || "用户级 Skill",
    fullPath: entry.skillPath || entry.entryFile || entry.relativeDirectory || "",
    indexSize: summarySize,
    fullSize: contentSize,
    lastUsed: null,
    tags: [],
    sourceRoot: entry.rootPath,
    contentHash: entry.contentHash,
    scope: entry.scope || "user"
  };
}

async function loadFromApi() {
  try {
    const response = await fetch("/api/overview", { cache: "no-store" });
    if (!response.ok) return false;
    const manifest = await response.json();
    if (manifest.scope !== "user" || !Array.isArray(manifest.skills)) return false;

    state.skills = manifest.skills;
    state.groups = Array.isArray(manifest.groups) && manifest.groups.length
      ? manifest.groups
      : [{ name: "未分组", color: "blue" }];
    state.activeFilter = "全部";
    state.sourceFilter = "all";
    state.sort = "name";
    state.loadedIds = new Set(state.skills.filter(s => state.loadedIds.has(s.id)).map(s => s.id));
    state.demoMode = false;
    state.sourceRoots = Array.isArray(manifest.roots) ? manifest.roots : [];
    state.platformList = Array.isArray(manifest.platforms) ? manifest.platforms : [];
    state.summary = manifest.summary || null;
    state.bridge = true;
    state.scanTime = manifest.generatedAt;
    if (state.translateOn) setTranslationDisplay(false);
    elements.sort.value = state.sort;
    elements.sourceChipLabel.textContent = "本机共享库";
    const s = manifest.summary || {};
    elements.lastScanLabel.textContent = `最近扫描 · ${state.skills.length} 个条目 · 开源 ${s.repo || 0} / 自建 ${s.local || 0}`;
    render();
    return true;
  } catch {
    return false;
  }
}

async function loadLocalIndex() {
  try {
    const response = await fetch("data/user-skill-index.json", { cache: "no-store" });
    if (!response.ok) return false;
    const manifest = await response.json();
    if (manifest.scope !== "user" || !Array.isArray(manifest.skills)) return;

    state.skills = manifest.skills.map(mapManifestSkill);
    state.groups = [{ name: "未分组", color: "blue" }];
    state.activeFilter = "全部";
    state.sourceFilter = "all";
    state.sort = "name";
    state.loadedIds = new Set(state.skills.filter(s => state.loadedIds.has(s.id)).map(s => s.id));
    state.demoMode = false;
    state.sourceRoots = Array.isArray(manifest.roots) ? manifest.roots : [];
    state.bridge = false;
    state.platformList = [];
    state.scanTime = manifest.generatedAt;
    if (state.translateOn) setTranslationDisplay(false);
    elements.sort.value = state.sort;
    applySavedGrouping();
    elements.sourceChipLabel.textContent = "本机用户级";
    elements.lastScanLabel.textContent = `文件快照 · ${state.skills.length} 个条目`;
    render();
    return true;
  } catch {
    return false;
  }
}

const pendingPlatformChanges = new Set();

function renderPlatformSwitches(skill) {
  const platforms = skill.platforms || {};
  const entries = Object.entries(platforms);
  if (entries.length === 0) return '<p class="drawer-section-copy">当前没有可用的平台入口。</p>';
  const labels = {
    link: "链接已核验", absent: "无平台入口", "real-dir": "独立目录", conflict: "入口位置已占用",
    "name-conflict": "平台已有另一份同名 Skill", "multiple-links": "该来源有多个入口", unverified: "无法核验"
  };
  return entries.map(([name, enabled]) => {
    const status = skill.platformStatus?.[name];
    const canToggle = !pendingPlatformChanges.has(name) && ["absent", "link"].includes(status?.state);
    const entryPaths = status?.entries?.map(entry => entry.linkPath) ||
      [status?.state === "name-conflict" ? status.target : status?.linkPath];
    return `
    <div class="platform-row">
      <span>${escapeHtml(name)} · ${escapeHtml(labels[status?.state] || "待核验")}${entryPaths.filter(Boolean).map(entryPath => `<small>${escapeHtml(entryPath)}</small>`).join("")}</span>
      <button ${canToggle ? "" : "disabled"} class="switch ${enabled ? "is-on" : ""}" type="button" role="switch" aria-checked="${enabled}"
        data-platform-toggle="${escapeHtml(name)}" aria-label="切换 ${escapeHtml(name)} 平台"><span></span></button>
    </div>
  `; }).join("");
}

function openDrawer(skillId) {
  const skill = state.skills.find((item) => item.id === skillId);
  if (!skill) return;
  state.selectedId = skillId;
  const group = getGroup(skill.group);
  const isLoaded = state.loadedIds.has(skill.id);
  const groupOptions = state.groups.map((item) => `
    <option value="${escapeHtml(item.name)}" ${item.name === skill.group ? "selected" : ""}>${escapeHtml(item.name)}</option>
  `).join("");

  elements.drawerContent.innerHTML = `
    <div class="drawer-hero">
      <span class="skill-symbol ${escapeHtml(skill.color)}">${escapeHtml(skill.symbol)}</span>
      <div><h2>${escapeHtml(skill.name)}</h2><p>${escapeHtml(skill.fullPath || skill.location)}</p></div>
    </div>
    <p class="drawer-description">${descriptionHtml(skill)}</p>
    <div class="drawer-actions">
      <button class="primary-button" id="drawer-load-button" type="button">${isLoaded ? "移出计划" : "加入计划"}</button>
      <button class="secondary-button" id="drawer-copy-button" type="button">复制位置</button>
    </div>
    <section class="drawer-section">
      <h3>索引信息</h3>
      <dl class="detail-grid">
        <div><dt>索引大小</dt><dd>${skill.indexSize.toFixed(1)} KB</dd></div>
        <div><dt>完整内容</dt><dd>${skill.fullSize.toFixed(1)} KB</dd></div>
        <div><dt>来源</dt><dd>${sourceBadge(skill)} ${escapeHtml(skill.upstreamRepo || "本地自建")}</dd></div>
        <div><dt>根目录</dt><dd>${escapeHtml(skill.rootLabel || "共享库")}${skill.duplicateName ? ' · <span class="dup-mark">同名来源</span>' : ""}</dd></div>
        <div><dt>内容哈希</dt><dd><code>${escapeHtml(skill.contentHashLocal || "")}</code></dd></div>
        <div><dt>当前状态</dt><dd>${isLoaded ? "已加入计划" : "仅保留索引"}</dd></div>
      </dl>
    </section>
    <section class="drawer-section">
      <h3>平台启用</h3>
      <p class="drawer-section-copy">开关管理上方路径对应的链接。独立安装目录可在来源平台管理。</p>
      <div class="platform-switches">
        ${renderPlatformSwitches(skill)}
      </div>
    </section>
    ${skill.kind === "repo" && !skill.duplicateName ? `<section class="drawer-section">
      <h3>上游更新</h3>
      <p class="drawer-section-copy">仓库 ${escapeHtml(skill.upstreamRepo || "")} · 更新后所有平台同时生效。</p>
      <div class="drawer-actions">
        <button class="secondary-button" id="drawer-check-update" type="button">检查更新</button>
        <button class="secondary-button" id="drawer-dry-update" type="button">预演更新</button>
      </div>
    </section>` : ""}
    <section class="drawer-section">
      <h3>归属分组</h3>
      <label class="form-field" for="drawer-group-select"><span class="sr-only">为 ${escapeHtml(skill.name)} 选择分组</span><select id="drawer-group-select">${groupOptions}</select></label>
      <div class="drawer-tags">${skill.tags.map((tag) => `<span class="group-tag ${escapeHtml(group.color)}">${escapeHtml(tag)}</span>`).join("")}</div>
    </section>
    <div class="drawer-notice"><span>◌</span><p>加入计划后，可以在“上下文计划”查看。宿主会话尚未接入。</p></div>
  `;

  elements.drawer.classList.add("is-open");
  elements.drawer.setAttribute("aria-hidden", "false");
  elements.drawerBackdrop.classList.add("is-visible");
  document.querySelector("#drawer-load-button").addEventListener("click", () => toggleLoaded(skill.id));
  document.querySelector("#drawer-copy-button").addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(skill.fullPath || skill.location);
      showToast("Skill 位置已复制");
    } catch { showToast("无法访问剪贴板，请手动复制显示的位置"); }
  });
  document.querySelector("#drawer-group-select").addEventListener("change", async (event) => {
    const select = event.target;
    select.disabled = true;
    await moveSkillToGroup(skill, select.value);
    select.value = skill.group;
    select.disabled = false;
  });

  elements.drawerContent.querySelectorAll("[data-platform-toggle]").forEach((button) => {
    button.addEventListener("click", async () => {
      const platform = button.dataset.platformToggle;
      if (pendingPlatformChanges.has(platform)) return;
      const enabled = button.getAttribute("aria-checked") !== "true";
      pendingPlatformChanges.add(platform);
      button.disabled = true;
      try {
        const result = await apiPost("/api/platform", { platform, id: skill.id, enabled });
        const status = result.status;
        if (!status) throw new Error("请重启 SkillDock 服务以核验平台链接");
        const affected = new Map((result.affected || [{ id: skill.id, status }]).map(item => [item.id, item.status]));
        for (const item of state.skills) {
          const platformStatus = affected.get(item.id);
          if (!platformStatus) continue;
          item.platformStatus[platform] = platformStatus;
          item.platforms[platform] = platformStatus.enabled;
        }
        const removed = result.result?.action === "disabled";
        if (removed && !affected.has(skill.id)) {
          state.skills = state.skills.filter(item => item.id !== skill.id);
          const sameName = state.skills.filter(item => item.name === skill.name);
          if (sameName.length === 1) sameName[0].duplicateName = false;
          state.loadedIds.delete(skill.id);
          if (state.selectedId === skill.id) closeDrawer();
          render();
        }
        const verified = enabled ? status.state === "link" : (removed && !status.enabled) || status.state === "absent";
        showToast(verified ? `${platform} · ${enabled ? "已核验链接目标" : "已核验入口移除"}` : "操作后状态与预期不符，请重新扫描");
      } catch (error) { showToast(error.message); }
      finally {
        pendingPlatformChanges.delete(platform);
        renderDrawerAfterChange();
      }
    });
  });

  const checkBtn = document.querySelector("#drawer-check-update");
  if (checkBtn) checkBtn.addEventListener("click", () => checkSingleUpdate(skill.name));
  const dryBtn = document.querySelector("#drawer-dry-update");
  if (dryBtn) dryBtn.addEventListener("click", () => dryRunUpdate(skill.name));
}

function renderDrawerAfterChange() {
  if (state.selectedId) openDrawer(state.selectedId);
}

function closeDrawer() {
  elements.drawer.classList.remove("is-open");
  elements.drawer.setAttribute("aria-hidden", "true");
  elements.drawerBackdrop.classList.remove("is-visible");
  state.selectedId = null;
}

function toggleLoaded(skillId) {
  const skill = state.skills.find((item) => item.id === skillId);
  if (!skill) return;
  if (state.loadedIds.has(skillId)) {
    state.loadedIds.delete(skillId);
    showToast(`已移出计划「${skill.name}」`);
  } else {
    state.loadedIds.add(skillId);
    showToast(`已加入计划「${skill.name}」`);
  }
  render();
  if (state.selectedId === skillId) openDrawer(skillId);
}

function clearLoaded() {
  if (state.loadedIds.size === 0) {
    showToast("计划已为空");
    return;
  }
  state.loadedIds.clear();
  render();
  if (state.selectedId) openDrawer(state.selectedId);
  showToast("本页计划已清空");
}

function showToast(message) {
  elements.toastMessage.textContent = message;
  elements.toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => elements.toast.classList.remove("is-visible"), 2600);
}

async function apiPost(url, body, options = {}) {
  const response = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body || {}),
    ...options
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok || data.error) throw new Error(data.error || `HTTP ${response.status}`);
  return data;
}

function openUpdatesModal(title, html) {
  document.querySelector("#updates-modal-title").textContent = title;
  elements.updatesContent.innerHTML = html;
  elements.updatesModal.classList.add("is-visible");
  elements.updatesModal.setAttribute("aria-hidden", "false");
  elements.updatesBackdrop.classList.add("is-visible");
}

function closeUpdatesModal() {
  elements.updatesModal.classList.remove("is-visible");
  elements.updatesModal.setAttribute("aria-hidden", "true");
  elements.updatesBackdrop.classList.remove("is-visible");
}

async function checkSingleUpdate(name) {
  showToast("正在检查上游更新…");
  try {
    const result = await apiPost("/api/updates/check", { skill: name, dryRun: false });
    const row = result.result.results.find((r) => r.name === name);
    if (!row) throw new Error("没有找到该 Skill 的更新信息");
    const status = row.updateAvailable ? "发现新版本" : ({
      "up-to-date": "追踪版本与上游一致", "baseline-set": "已记录上游追踪基线",
      "check-failed": "上游未返回提交信息", error: row.error || "检查失败"
    }[row.status] || row.status);
    openUpdatesModal(`${name} · 更新检查`, `
      <p class="modal-copy">${escapeHtml(status)} · 仓库 ${escapeHtml(row.repo || "")}</p>
      <div class="update-row"><span>本地版本</span><code>${escapeHtml((row.localCommit || "无").slice(0, 12))}</code></div>
      <div class="update-row"><span>上游版本</span><code>${escapeHtml((row.remoteCommit || "无").slice(0, 12))}</code></div>
      ${row.remoteMessage ? `<div class="update-row"><span>提交说明</span><span>${escapeHtml(row.remoteMessage)}</span></div>` : ""}
      <div class="modal-actions"><button class="primary-button" id="close-updates-inline" type="button">知道了</button></div>
    `);
    document.querySelector("#close-updates-inline").addEventListener("click", closeUpdatesModal);
  } catch (error) {
    showToast(error.message);
  }
}

function dryRunUpdate(name) {
  openUpdatesModal(`${name} · 预演更新`, `
    <p class="modal-copy">预演只检查并展示计划，不写入任何文件。</p>
    <div class="modal-actions">
      <button class="secondary-button" id="cancel-dry" type="button">取消</button>
      <button class="primary-button" id="confirm-dry" type="button">开始预演</button>
    </div>
  `);
  document.querySelector("#cancel-dry").addEventListener("click", closeUpdatesModal);
  document.querySelector("#confirm-dry").addEventListener("click", async () => {
    closeUpdatesModal();
    showToast("正在预演…");
    try {
      const result = await apiPost("/api/updates/apply", { skill: name, dryRun: true });
      openUpdatesModal(`${name} · 预演结果`, `
        <div class="update-row"><span>当前版本</span><code>${escapeHtml((result.result.fromCommit || "无基线").slice(0, 12))}</code></div>
        <div class="update-row"><span>目标版本</span><code>${escapeHtml(result.result.toCommit.slice(0, 12))}</code></div>
        <div class="update-row"><span>目标目录</span><code>${escapeHtml(result.result.targetDir)}</code></div>
        <details><summary>计划写入 ${result.result.files.length} 个文件</summary>${result.result.files.map(file => `<p><code>${escapeHtml(file)}</code></p>`).join("")}</details>
        <p class="modal-copy">未修改任何文件。正式更新会影响所有平台。</p>
        <div class="modal-actions"><button class="primary-button" id="close-updates-inline" type="button">知道了</button></div>
      `);
      document.querySelector("#close-updates-inline").addEventListener("click", closeUpdatesModal);
    } catch (error) {
      showToast(error.message);
    }
  });
}

async function openTranslateSettings() {
  let cfg;
  try {
    const res = await fetch("/api/translate/config");
    const data = await res.json();
    if (!res.ok || !data.config) throw new Error(data.error || "无法读取本机翻译配置");
    cfg = data.config;
  } catch (e) {
    showToast(e.message);
    return;
  }
  const probe = cfg.local ? await fetch("/api/translate/probe?port=8080").then(r => r.json()).catch(() => null) : null;
  openUpdatesModal("翻译设置", `
    <p class="modal-copy">推荐本地模型：腾讯混元 HY-MT1.5-1.8B，无需联网、无需密钥。运行 start-translator.cmd 启动后点"检测本地服务"。</p>
    <div class="local-model-row">
      <button class="secondary-button" id="tr-probe" type="button">检测本地服务</button>
      <span id="tr-probe-status" class="probe-status">${probe ? (probe.running ? `运行中 · ${escapeHtml(probe.models.join(', '))}` : "未运行") : "未检测"}</span>
    </div>
    <button class="primary-button wide-button" id="tr-use-local" type="button">使用本地模型（127.0.0.1:8080）</button>
    <p class="modal-copy">远程模式会把索引中的 Skill 描述发送到下方端点。留空端点并保存可使用离线词典。</p>
    <label class="form-field" for="tr-endpoint"><span>API 端点（含 /v1）</span>
      <input id="tr-endpoint" type="text" placeholder="https://api.example.com/v1" value="${escapeHtml(cfg.endpoint || "")}" />
    </label>
    <label class="form-field" for="tr-key"><span>API 密钥</span>
      <input id="tr-key" type="password" placeholder="${cfg.apiKey ? "已设置，留空保持不变" : "sk-..."}" value="" />
    </label>
    <label class="form-field" for="tr-model"><span>模型名称</span>
      <input id="tr-model" type="text" placeholder="gpt-4o-mini" value="${escapeHtml(cfg.model || "")}" />
    </label>
    <p class="modal-copy">密钥仅保存在本机独立数据库，不会发送到除你指定端点以外的任何地方。</p>
    <div class="modal-actions">
      <button class="secondary-button" id="tr-cancel" type="button">取消</button>
      <button class="secondary-button" id="tr-clear" type="button">清空缓存</button>
      <button class="primary-button" id="tr-save" type="button">保存</button>
    </div>
  `);
  document.querySelector("#tr-cancel").addEventListener("click", closeUpdatesModal);
  document.querySelector("#tr-probe").addEventListener("click", async () => {
    const status = document.querySelector("#tr-probe-status");
    status.textContent = "检测中…";
    try {
      const r = await fetch("/api/translate/probe?port=8080").then(x => x.json());
      status.textContent = r.running ? `运行中 · ${r.models.join(', ')}` : `未运行（${r.error || "无响应"}）`;
    } catch (e) { status.textContent = `检测失败：${e.message}`; }
  });
  document.querySelector("#tr-use-local").addEventListener("click", async () => {
    try {
      const r = await fetch("/api/translate/probe?port=8080").then(x => x.json());
      if (!r.running) { showToast("本地服务未运行，请先执行 start-translator.cmd"); return; }
      await apiPost("/api/translate/config", {
        endpoint: "http://127.0.0.1:8080/v1",
        model: r.models[0] || "hy-mt",
        apiKey: "",
        local: true,
        enabled: true,
      });
      closeUpdatesModal();
      resetTranslationDisplay();
      showToast("本地模型已就绪，点击「翻译描述」开始");
    } catch (e) { showToast(e.message); }
  });
  document.querySelector("#tr-clear").addEventListener("click", async () => {
    try {
      await apiPost("/api/translate/cache", {}, { method: "DELETE" });
      resetTranslationDisplay();
      showToast("翻译缓存已清空");
    } catch (e) { showToast(e.message); }
  });
  document.querySelector("#tr-save").addEventListener("click", async () => {
    const patch = {
      endpoint: document.querySelector("#tr-endpoint").value.trim(),
      model: document.querySelector("#tr-model").value.trim(),
      enabled: !!document.querySelector("#tr-endpoint").value.trim(),
      local: false,
    };
    const key = document.querySelector("#tr-key").value.trim();
    if (key) patch.apiKey = key;
    if (!patch.endpoint) patch.apiKey = "";
    try {
      await apiPost("/api/translate/config", patch);
      closeUpdatesModal();
      resetTranslationDisplay();
      showToast(patch.enabled ? "模型配置已保存，点击「翻译描述」开始" : "已切换到离线词典");
    } catch (e) { showToast(e.message); }
  });
}

async function checkAllUpdates() {
  showToast("正在检查所有开源 Skill 的上游更新…");
  try {
    const result = await apiPost("/api/updates/check", { dryRun: false });
    const rows = result.result.results;
    const available = rows.filter((r) => r.updateAvailable);
    const failed = rows.filter((r) => ["error", "check-failed"].includes(r.status));
    const html = `
      <p class="modal-copy">检查 ${result.result.count} 个开源条目 · ${available.length} 个可更新${failed.length ? ` · ${failed.length} 个检查失败` : ""}</p>
      <div class="updates-list">
        ${available.length
          ? available.map((r) => `<div class="update-row">
              <span>${escapeHtml(r.name)}<small>${escapeHtml(r.remoteMessage || "")}</small></span>
              <span class="update-row-actions"><code>${escapeHtml(r.remoteCommit.slice(0, 8))}</code>
              <button class="update-now-button" data-update-name="${escapeHtml(r.name)}" type="button">更新</button></span>
            </div>`).join("")
          : '<p class="modal-copy">已完成检查的条目中暂无可更新项。首次检查会记录上游追踪基线。</p>'}
        ${failed.map(r => `<div class="update-row"><span>${escapeHtml(r.name)}</span><small>${escapeHtml(r.error || "上游未返回提交信息")}</small></div>`).join("")}
      </div>
      <div class="modal-actions"><button class="secondary-button" id="close-updates-inline" type="button">关闭</button>${available.length ? '<button class="primary-button" id="update-all-inline" type="button">全部更新</button>' : ""}</div>
    `;
    openUpdatesModal("上游更新检查", html);
    document.querySelector("#close-updates-inline").addEventListener("click", closeUpdatesModal);

    elements.updatesContent.querySelectorAll("[data-update-name]").forEach((button) => {
      button.addEventListener("click", () => confirmApplyUpdate(button.dataset.updateName));
    });
    const allBtn = document.querySelector("#update-all-inline");
    if (allBtn) allBtn.addEventListener("click", () => confirmApplyUpdate(available.map(r => r.name)));
  } catch (error) {
    showToast(error.message);
  }
}

async function confirmApplyUpdate(names) {
  const list = Array.isArray(names) ? names : [names];
  const label = list.length === 1 ? escapeHtml(list[0]) : `${list.length} 个 Skill`;
  openUpdatesModal("确认更新", `
    <p class="modal-copy">即将更新 <strong>${label}</strong>。共享此来源的各平台将使用更新后的文件，原始文件将备份到索引数据库旁的 backups 目录。</p>
    <div class="modal-actions">
      <button class="secondary-button" id="apply-cancel" type="button">取消</button>
      <button class="primary-button" id="apply-confirm" type="button">确认更新</button>
    </div>
  `);
  document.querySelector("#apply-cancel").addEventListener("click", closeUpdatesModal);
  document.querySelector("#apply-confirm").addEventListener("click", async () => {
    const btn = document.querySelector("#apply-confirm");
    btn.disabled = true;
    btn.textContent = "更新中…";
    const results = [];
    for (const name of list) {
      try {
        const r = await apiPost("/api/updates/apply", { skill: name });
        results.push({ name, ok: true, plan: r.result });
      } catch (e) {
        results.push({ name, ok: false, error: e.message });
      }
    }
    const okCount = results.filter(r => r.ok).length;
    openUpdatesModal("更新结果", `
      <p class="modal-copy">成功 ${okCount} / ${results.length}</p>
      <div class="updates-list">
        ${results.map(r => `<div class="update-row"><span>${escapeHtml(r.name)}<small>${escapeHtml(r.ok ? (r.plan.toCommit || "").slice(0, 12) : r.error)}</small></span><code>${r.ok ? "成功" : "失败"}</code></div>`).join("")}
      </div>
      <div class="modal-actions"><button class="primary-button" id="close-updates-inline" type="button">关闭</button></div>
    `);
    document.querySelector("#close-updates-inline").addEventListener("click", closeUpdatesModal);
    showToast(`更新完成：成功 ${okCount} / ${results.length}`);
  });
}

function openGroupModal() {
  elements.groupModal.classList.add("is-visible");
  elements.groupModal.setAttribute("aria-hidden", "false");
  elements.modalBackdrop.classList.add("is-visible");
  const input = document.querySelector("#group-name-input");
  input.value = "";
  window.setTimeout(() => input.focus(), 20);
}

function closeGroupModal() {
  elements.groupModal.classList.remove("is-visible");
  elements.groupModal.setAttribute("aria-hidden", "true");
  elements.modalBackdrop.classList.remove("is-visible");
}

async function createGroup() {
  const input = document.querySelector("#group-name-input");
  const name = input.value.trim();
  const color = document.querySelector("#group-color-select").value;
  if (!name) {
    input.focus();
    showToast("请先填写分组名称");
    return;
  }
  if (state.groups.some((group) => group.name === name) || name === "全部") {
    input.focus();
    showToast("这个分组名称已经存在");
    return;
  }
  const submit = document.querySelector("#create-group-button");
  if (submit.disabled) return;
  submit.disabled = true;
  try {
    const hex = {green:"#1D9E75", blue:"#378ADD", amber:"#BA7517", purple:"#7F77DD", rose:"#D4537E"};
    const result = state.bridge ? await apiPost("/api/groups", { name, color: hex[color] }) : {};
    state.groups.push({ name, color, id: result.group?.id });
    state.managedGroup = name;
    if (!state.bridge) saveGroupConfig();
  } catch (error) {
    showToast(error.message);
    return;
  } finally { submit.disabled = false; }
  closeGroupModal();
  render();
  showToast(`分组「${name}」已创建`);
}

function setView(view) {
  state.currentView = ["all", "groups", "context", "mcp"].includes(view) ? view : "overview";
  if (location.hash !== "#" + state.currentView) location.hash = state.currentView;
  renderViewCopy();
  window.scrollTo(0, 0);
}

window.addEventListener("hashchange", () => setView(location.hash.slice(1)));
document.querySelectorAll("[data-go]").forEach(button => button.onclick = () => setView(button.dataset.go));
document.querySelector("#manage-create").onclick = openGroupModal;
document.querySelector("#manage-tabs").onclick = event => {
  const button = event.target.closest("[data-manage]");
  if (button) { state.managedGroup = button.dataset.manage; renderGroupPage(); }
};
document.querySelector("#group-members").onclick = event => {
  const button = event.target.closest("[data-member]");
  if (button) openDrawer(button.dataset.member);
};

async function scanIndex() {
  const button = document.querySelector("#scan-button");
  const original = button.innerHTML;
  button.disabled = true;
  button.innerHTML = '<span class="scan-spinner" aria-hidden="true"></span> 正在扫描';
  try {
    const ok = await loadFromApi();
    if (ok) {
      elements.lastScanLabel.textContent = `刚刚扫描 · ${state.skills.length} 个条目`;
      showToast("用户级 Skill 索引已刷新");
    } else {
      if (await loadLocalIndex()) showToast("实时扫描不可用，已读取索引快照");
      else showToast("实时扫描与索引快照均不可用，保留上次结果");
    }
  } catch (error) {
    showToast(`扫描失败：${error.message}`);
  } finally {
    button.disabled = false;
    button.innerHTML = original;
  }
}

document.querySelectorAll(".nav-item").forEach((item) => {
  item.addEventListener("click", () => setView(item.dataset.view));
});

const pendingGroupMoves = new Set();
let draggedCard = null;
let dropTab = null;

async function moveSkillToGroup(skill, name) {
  const group = state.groups.find(item => item.name === name);
  if (!group || skill.group === name || pendingGroupMoves.has(skill.id)) return;
  pendingGroupMoves.add(skill.id);
  try {
    if (state.bridge) await apiPost("/api/skill/meta", { id: skill.id, groupId: group.id });
    skill.group = name;
    if (!state.bridge) saveGroupConfig();
    render();
    if (state.selectedId === skill.id) openDrawer(skill.id);
    showToast(`${skill.name} 已归入「${name}」`);
    return true;
  } catch (error) {
    showToast(`移动失败：${error.message}`);
  } finally {
    pendingGroupMoves.delete(skill.id);
  }
}

function highlightDropTab(tab) {
  if (dropTab === tab) return;
  dropTab?.classList.remove("drop-target");
  dropTab = tab;
  dropTab?.classList.add("drop-target");
}

function finishCardDrag() {
  highlightDropTab(null);
  elements.filterTabs.classList.remove("drag-active");
  draggedCard?.classList.remove("dragging");
  draggedCard = null;
}

elements.skillList.addEventListener("dragstart", event => {
  const card = event.target.closest("[data-skill-id]");
  if (!card || card.draggable === false || pendingGroupMoves.has(card.dataset.skillId)) {
    event.preventDefault();
    return;
  }
  draggedCard = card;
  event.dataTransfer.setData("application/x-skilldock-id", card.dataset.skillId);
  event.dataTransfer.effectAllowed = "move";
  card.classList.add("dragging");
  elements.filterTabs.classList.add("drag-active");
});
elements.skillList.addEventListener("dragend", finishCardDrag);
elements.filterTabs.addEventListener("dragover", event => {
  const tab = event.target.closest("[data-filter]");
  if (!draggedCard || !tab || tab.dataset.filter === "全部") {
    highlightDropTab(null);
    return;
  }
  event.preventDefault();
  event.dataTransfer.dropEffect = "move";
  highlightDropTab(tab);
});
elements.filterTabs.addEventListener("dragleave", event => {
  if (!dropTab?.contains(event.relatedTarget)) highlightDropTab(null);
});
elements.filterTabs.addEventListener("drop", async event => {
  const tab = event.target.closest("[data-filter]");
  const name = tab?.dataset.filter;
  const id = event.dataTransfer.getData("application/x-skilldock-id");
  if (!draggedCard || id !== draggedCard.dataset.skillId || !name || name === "全部") return;
  event.preventDefault();
  finishCardDrag();
  const skill = state.skills.find(item => item.id === id);
  if (!skill || skill.group === name) return;
  tab.classList.add("drop-saving");
  try {
    if (await moveSkillToGroup(skill, name)) {
      // Saving rerenders the tabs. Animate the new target with its updated count.
      const savedTab = Array.from(elements.filterTabs.children).find(item => item.dataset.filter === name);
      savedTab?.classList.add("drop-received");
    }
  } finally {
    tab.classList.remove("drop-saving");
  }
});

elements.filterTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-filter]");
  if (!tab) return;
  state.activeFilter = tab.dataset.filter;
  render();
});

elements.sourceTabs.addEventListener("click", (event) => {
  const tab = event.target.closest("[data-source]");
  if (!tab) return;
  state.sourceFilter = tab.dataset.source;
  render();
});

elements.translateButton.addEventListener("click", toggleTranslate);
document.querySelector("#translate-settings-button").addEventListener("click", openTranslateSettings);
(function bindUsageChip() {
  const wrap = document.querySelector("#usage-chip-wrap");
  const pop = document.querySelector("#usage-popover");
  if (!wrap || !pop) return;
  let pinned = false;
  wrap.addEventListener("mouseenter", () => { pop.hidden = false; });
  wrap.addEventListener("mouseleave", () => { if (!pinned) pop.hidden = true; });
  document.querySelector("#usage-chip").addEventListener("click", () => {
    pinned = !pinned;
    pop.hidden = !pinned;
  });
  document.addEventListener("click", e => {
    if (!wrap.contains(e.target)) { pinned = false; pop.hidden = true; }
  });
})();

document.querySelector("#usage-report-button").addEventListener("click", async () => {
  try {
    const r = await apiPost("/api/skill/usage/report", {});
    openUpdatesModal("会话报告已写入", `
      <p class="modal-copy">报告已保存到索引数据库旁的 reports 目录。文件位置为 <code>${escapeHtml(r.file)}</code></p>
      <p class="modal-copy">报告仅包含调用统计。本次记录中，索引内使用 ${r.used} 个 / ${r.stats.totalCalls} 次调用。</p>
      <div class="modal-actions"><button class="primary-button" id="close-updates-inline" type="button">知道了</button></div>
    `);
    document.querySelector("#close-updates-inline").addEventListener("click", closeUpdatesModal);
  } catch (e) { showToast(e.message); }
});

document.querySelector("#mcp-refresh").addEventListener("click", async () => {
  state.mcpPending = [];
  state.mcpLoaded = false;
  if (await loadMcp(true)) showToast("已重新扫描各平台配置");
});
document.querySelector("#mcp-clear-pending").addEventListener("click", () => {
  state.mcpPending = [];
  renderMcp();
});
document.querySelector("#mcp-apply").addEventListener("click", applyMcpPending);
elements.checkUpdatesButton.addEventListener("click", checkAllUpdates);
document.querySelector("#close-updates-button").addEventListener("click", closeUpdatesModal);
elements.updatesBackdrop.addEventListener("click", closeUpdatesModal);

elements.skillList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-open-skill]");
  const card = event.target.closest("[data-skill-id]");
  if (button) {
    openDrawer(button.dataset.openSkill);
    return;
  }
  if (card) openDrawer(card.dataset.skillId);
});

elements.loadedList.addEventListener("click", (event) => {
  const button = event.target.closest("[data-unload-skill]");
  if (button) toggleLoaded(button.dataset.unloadSkill);
});

elements.search.addEventListener("input", (event) => {
  state.query = event.target.value;
  renderSkillList();
});

elements.sort.addEventListener("change", (event) => {
  state.sort = event.target.value;
  renderSkillList();
});

document.querySelector("#clear-search-button").addEventListener("click", () => {
  state.query = "";
  elements.search.value = "";
  renderSkillList();
  elements.search.focus();
});

document.querySelector("#scan-button").addEventListener("click", scanIndex);
document.querySelector("#refresh-index-button").addEventListener("click", scanIndex);
document.querySelector("#shortcuts-button").addEventListener("click", () => showToast("按 / 聚焦搜索，按 Esc 关闭面板"));
document.querySelector(".avatar-button").addEventListener("click", () => showToast("设置入口将在宿主桥接层接入"));
document.querySelector("#new-group-button").addEventListener("click", openGroupModal);
document.querySelector("#close-modal-button").addEventListener("click", closeGroupModal);
document.querySelector("#cancel-group-button").addEventListener("click", closeGroupModal);
document.querySelector("#create-group-button").addEventListener("click", createGroup);
document.querySelector("#modal-backdrop").addEventListener("click", closeGroupModal);
document.querySelector("#close-drawer-button").addEventListener("click", closeDrawer);
elements.drawerBackdrop.addEventListener("click", closeDrawer);
document.querySelector("#clear-loaded-button").addEventListener("click", clearLoaded);

elements.indexModeSwitch.addEventListener("click", () => {
  state.indexOnly = !state.indexOnly;
  render();
  showToast(state.indexOnly ? "已计入索引摘要" : "仅估算已选条目");
});

document.addEventListener("keydown", (event) => {
  if (event.key === "/" && !event.target.closest("input, select, textarea, [role=dialog], .detail-drawer")) {
    event.preventDefault();
    setView("all");
    elements.search.focus();
  }
  if (event.key === "Escape") {
    if (elements.updatesModal.classList.contains("is-visible")) closeUpdatesModal();
    else if (elements.groupModal.classList.contains("is-visible")) closeGroupModal();
    else if (elements.drawer.classList.contains("is-open")) closeDrawer();
  }
});

loadFromApi().then(async ok => {
  if (ok) {
    loadSkillUsage();
    loadPlatformUsage();
  } else if (!await loadLocalIndex()) {
    elements.lastScanLabel.textContent = "本机服务与快照均不可用，当前显示示例";
    elements.sourceChipLabel.textContent = "演示索引";
    render();
  }
  if (location.hash) setView(location.hash.slice(1));
});
