import { riskRules, severityMeta, signLabels } from './data/rules.js';
import { templates, clauseLibrary } from './data/templates.js';
import {
  sampleProject,
  sampleAnswers,
  defaultProject,
  defaultEconomicsInput
} from './data/sample.js';
import { evaluateRisk, getApplicableRules } from './lib/risk-engine.js';
import { calculateAllScenarios, bestScenario } from './lib/economics.js';

const app = document.getElementById('app');
const modalRoot = document.getElementById('modalRoot');

const KEYS = {
  project: 'chutong_project_v1',
  answers: 'chutong_answers_v1',
  assessment: 'chutong_assessment_v1',
  ecoInput: 'chutong_eco_input_v1',
  ecoResults: 'chutong_eco_results_v1',
  feedbacks: 'chutong_feedbacks_v1'
};

function load(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function save(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // 浏览器禁用 localStorage 时，原型仍可运行，只是不持久化。
  }
}

const state = {
  project: { ...defaultProject, ...(load(KEYS.project, {}) || {}) },
  answers: load(KEYS.answers, {}) || {},
  assessment: load(KEYS.assessment, null),
  ecoInput: { ...defaultEconomicsInput, ...(load(KEYS.ecoInput, {}) || {}) },
  ecoResults: load(KEYS.ecoResults, null),
  feedbacks: load(KEYS.feedbacks, []) || []
};

if (!state.answers || typeof state.answers !== 'object') state.answers = {};
if (!Array.isArray(state.feedbacks)) state.feedbacks = [];

function saveProject() {
  save(KEYS.project, state.project);
}

function saveAnswers() {
  save(KEYS.answers, state.answers);
}

function saveAssessment() {
  save(KEYS.assessment, state.assessment);
}

function saveEcoInput() {
  save(KEYS.ecoInput, state.ecoInput);
}

function saveEcoResults() {
  save(KEYS.ecoResults, state.ecoResults);
}

function saveFeedbacks() {
  save(KEYS.feedbacks, state.feedbacks);
}

/* ------------------------------------------------------------------ */
/* Utilities                                                           */
/* ------------------------------------------------------------------ */

function esc(value = '') {
  return String(value).replace(/[&<>"']/g, (char) => {
    const map = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return map[char];
  });
}

const numberFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });

function money(value) {
  if (!Number.isFinite(Number(value))) return '—';
  const n = Number(value);
  return `${n < 0 ? '-' : ''}¥${numberFormatter.format(Math.abs(n))}`;
}

function moneyShort(value) {
  if (!Number.isFinite(Number(value))) return '—';
  const n = Number(value);
  const sign = n < 0 ? '-' : '';
  const abs = Math.abs(n);
  if (abs >= 100000000) return `${sign}¥${(abs / 100000000).toFixed(2)}亿`;
  if (abs >= 10000) return `${sign}¥${(abs / 10000).toFixed(1)}万`;
  return `${sign}¥${Math.round(abs)}`;
}

function paybackText(value) {
  if (!Number.isFinite(value)) return '—';
  return `${value.toFixed(1)} 年`;
}

function irrText(value) {
  if (!Number.isFinite(value)) return '—';
  return `${(value * 100).toFixed(1)}%`;
}

function pctText(value) {
  if (!Number.isFinite(Number(value))) return '—';
  return `${(Number(value) * 100).toFixed(0)}%`;
}

function storageLabel(value) {
  return { none: '暂不配储', self: '自建储能', shared: '共享储能' }[value] || '未选择';
}

function levelClass(level) {
  return { 高: 'danger', 中: 'warn', 低: 'ok' }[level] || 'neutral';
}

function levelKey(level) {
  return { 高: 'high', 中: 'medium', 低: 'low' }[level] || 'low';
}

function severityPill(severity) {
  return `<span class="pill pill-${severity === 'high' ? 'danger' : severity === 'medium' ? 'warn' : 'ok'}">${severityMeta[severity]?.label || severity}</span>`;
}

function formatDate(value, short = false) {
  const date = value ? new Date(value) : new Date();
  if (Number.isNaN(date.getTime())) return '';
  return date.toLocaleString('zh-CN', {
    year: short ? undefined : 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function option(value, label, current) {
  return `<option value="${esc(value)}" ${String(current) === String(value) ? 'selected' : ''}>${esc(label)}</option>`;
}

function pageHead(eyebrow, title, description) {
  return `
    <div class="container page-head">
      <span class="eyebrow">${esc(eyebrow)}</span>
      <h1>${esc(title)}</h1>
      <p>${esc(description)}</p>
    </div>
  `;
}

const ICONS = {
  shield: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 4.5 6v5.5c0 4.4 3.1 7.6 7.5 9.5 4.4-1.9 7.5-5.1 7.5-9.5V6L12 3Z"/><path d="m8.8 12.2 2.1 2.1 4.4-4.4"/></svg>`,
  file: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M7 3h7l4 4v14H7z"/><path d="M14 3v4h4"/><path d="M10 12h5M10 16h5"/></svg>`,
  chart: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19V5M4 19h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13a5 5 0 0 0 7.1.1l2-2A5 5 0 0 0 12 4l-1 1"/><path d="M14 11a5 5 0 0 0-7.1-.1l-2 2A5 5 0 0 0 12 20l1-1"/></svg>`,
  arrow: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>`,
  check: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 4.5 4.5L19 7"/></svg>`,
  lock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>`,
  clock: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>`,
  layers: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m12 3 9 5-9 5-9-5 9-5Z"/><path d="m3 12 9 5 9-5"/><path d="m3 16 9 5 9-5"/></svg>`,
  alert: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.8 19h18.4L12 3Z"/><path d="M12 9v4M12 16h.01"/></svg>`
};

function icon(name) {
  return `<span class="icon" aria-hidden="true">${ICONS[name] || ''}</span>`;
}

let toastTimer = null;
function showToast(message) {
  document.querySelectorAll('.toast').forEach((node) => node.remove());
  const node = document.createElement('div');
  node.className = 'toast';
  node.setAttribute('role', 'status');
  node.textContent = message;
  document.body.appendChild(node);
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => node.remove(), 2800);
}

/* ------------------------------------------------------------------ */
/* Modal                                                               */
/* ------------------------------------------------------------------ */

function openModal(html) {
  modalRoot.innerHTML = html;
  document.body.classList.add('modal-open');
  const closeButton = modalRoot.querySelector('[data-close-modal]');
  if (closeButton) closeButton.focus();
}

function closeModal() {
  modalRoot.innerHTML = '';
  document.body.classList.remove('modal-open');
}

function downloadTemplate(id) {
  const template = templates.find((item) => item.id === id);
  if (!template) return;
  const blob = new Blob([template.content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `储合通-${template.title}-草案.txt`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('模板草案已开始下载');
}

function openTemplateModal(id) {
  const template = templates.find((item) => item.id === id);
  if (!template) return;
  openModal(`
    <div class="modal-backdrop">
      <div class="modal" role="dialog" aria-modal="true" aria-labelledby="templateModalTitle">
        <div class="modal-head">
          <div>
            <span class="eyebrow">CONTRACT DRAFT</span>
            <h2 id="templateModalTitle">${esc(template.title)}</h2>
            <p class="small muted" style="margin: 6px 0 0">${esc(template.subtitle)}</p>
          </div>
          <button class="icon-button" type="button" data-close-modal aria-label="关闭">×</button>
        </div>
        <div class="modal-body">
          <p>${esc(template.description)}</p>
          <p><strong>提示：</strong>这是演示草案，不是针对具体项目的法律意见；正式使用前请由持证律师审核。</p>
          <pre class="template-text">${esc(template.content)}</pre>
        </div>
        <div class="modal-foot">
          <button class="btn btn-primary" type="button" data-download-template="${esc(template.id)}">${icon('file')} 下载草案 (.txt)</button>
          <button class="btn btn-ghost" type="button" data-close-modal>关闭</button>
        </div>
      </div>
    </div>
  `);
}

/* ------------------------------------------------------------------ */
/* Shell                                                               */
/* ------------------------------------------------------------------ */

const NAV_ITEMS = [
  { route: 'home', label: '首页' },
  { route: 'assessment', label: '风险体检' },
  { route: 'calculator', label: '收益测算' },
  { route: 'templates', label: '合同模板' },
  { route: 'report', label: '报告' },
  { route: 'feedback', label: '试用反馈' },
  { route: 'about', label: '关于' }
];

const PAGE_TITLES = {
  home: '储合通｜工商业分布式光伏配储 · 合规与收益',
  assessment: '风险体检｜储合通',
  risk: '风险结果｜储合通',
  calculator: '收益测算｜储合通',
  templates: '合同模板｜储合通',
  report: '项目报告｜储合通',
  feedback: '试用反馈｜储合通',
  about: '关于储合通'
};

function navLink(route, label, currentRoute) {
  const active = route === currentRoute;
  return `<a href="#/${route}" class="${active ? 'is-active' : ''}" ${active ? 'aria-current="page"' : ''}>${label}</a>`;
}

function shell(route, content) {
  return `
    <header class="site-header">
      <div class="container header-inner">
        <a class="brand" href="#/home" aria-label="储合通首页">
          <span class="brand-mark">储</span>
          <span class="brand-text">
            <strong>储合通</strong>
            <small>分布式光伏配储 · 合规与收益</small>
          </span>
        </a>
        <nav class="site-nav" aria-label="主导航">
          ${NAV_ITEMS.map((item) => navLink(item.route, item.label, route)).join('')}
        </nav>
        <a class="btn btn-primary btn-small header-cta" href="#/assessment">开始体检</a>
      </div>
    </header>
    <main id="main">${content}</main>
    <footer class="site-footer">
      <div class="container footer-inner">
        <div>
          <div class="footer-brand"><span class="brand-mark">储</span>储合通 · 参赛演示原型</div>
          <p class="footer-note">风险提示与收益测算工具，不构成法律意见或投资建议。风险规则与合同模板需由专业律师复核；数据保存在本地浏览器。</p>
        </div>
        <div class="footer-links">
          <a href="#/assessment">风险体检</a>
          <a href="#/calculator">收益测算</a>
          <a href="#/templates">合同模板</a>
          <a href="#/feedback">试用反馈</a>
          <a href="#/about">关于</a>
        </div>
      </div>
    </footer>
  `;
}

/* ------------------------------------------------------------------ */
/* Home                                                               */
/* ------------------------------------------------------------------ */

function riskBars(sampleScenarios, sampleBest) {
  const labels = { none: '不配储', self: '自建储能', shared: '共享储能' };
  const maxNpv = Math.max(1, ...Object.values(sampleScenarios).map((item) => item.npv));
  return ['none', 'self', 'shared']
    .map((key) => {
      const result = sampleScenarios[key];
      const width = Math.max(8, Math.round((Math.max(0, result.npv) / maxNpv) * 100));
      return `
        <div class="mini-bar-row">
          <span>${labels[key]}</span>
          <span class="mini-bar-track"><span class="mini-bar-fill ${sampleBest === key ? 'is-best' : ''}" style="width:${width}%"></span></span>
          <span class="mini-bar-value">${moneyShort(result.npv)}</span>
        </div>
      `;
    })
    .join('');
}

function renderHome() {
  const sampleRisk = evaluateRisk(sampleProject, sampleAnswers);
  const sampleScenarios = calculateAllScenarios(defaultEconomicsInput);
  const sampleBest = bestScenario(sampleScenarios);
  const topRisks = sampleRisk.topActions;

  return `
    <section class="hero">
      <div class="container hero-grid">
        <div class="hero-copy">
          <span class="eyebrow">创新创业作品 · 演示原型</span>
          <h1>先算清收益，<br /><span class="hero-accent">再签好合同。</span></h1>
          <p class="hero-lead">工商业分布式光伏配储，往往卡在“合同看不懂、收益算不清、风险没人管”。储合通把风险体检、合同要点和配储收益测算放进同一个工作台。</p>
          <div class="hero-actions">
            <a class="btn btn-primary" href="#/assessment">${icon('shield')} 开始风险体检</a>
            <a class="btn btn-ghost" href="#/calculator">${icon('chart')} 先算收益</a>
            <button class="btn btn-ghost" type="button" data-action="sample">看示例结果 ${icon('arrow')}</button>
          </div>
          <div class="hero-meta">
            <span>${icon('check')} ${riskRules.length} 项风险规则</span>
            <span>${icon('chart')} 3 种配储情景</span>
            <span>${icon('lock')} 无需登录 · 本地保存</span>
          </div>
        </div>
        <aside class="hero-panel" aria-label="示例风险报告预览">
          <div class="panel-top">
            <span class="eyebrow">示例体检 · SAMPLE</span>
            <span class="pill pill-${levelClass(sampleRisk.level)}">${sampleRisk.level}风险</span>
          </div>
          <h2 class="panel-title">${esc(sampleProject.name)}</h2>
          <p class="panel-sub">${esc(sampleProject.region)} · ${esc(sampleProject.stage)} · ${storageLabel(sampleProject.storageType)}</p>
          <div class="score-row">
            <div class="score-ring ${levelKey(sampleRisk.level)}" style="--score:${sampleRisk.riskScore}">
              <div class="score-inner"><strong>${sampleRisk.riskScore}</strong><span>风险分</span></div>
            </div>
            <ul class="mini-list">
              ${topRisks.map((risk) => `<li><span class="dot dot-${risk.severity === 'high' ? 'danger' : risk.severity === 'medium' ? 'warn' : 'ok'}"></span>${esc(risk.hint)}</li>`).join('')}
            </ul>
          </div>
          <div class="mini-bars">${riskBars(sampleScenarios, sampleBest)}</div>
          <p class="panel-note">演示数据 · 不构成法律意见或投资建议</p>
        </aside>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">HOW IT WORKS</span>
          <h2>把复杂的配储项目，拆成四步。</h2>
          <p>先看风险，再算收益，最后落到合同要点。每一步都能留下可复核的记录。</p>
        </div>
        <div class="process-grid">
          <article class="step-card">
            <span class="step-num">01 / 填项目</span>
            <h3>用 5 分钟说清项目</h3>
            <p>屋顶、负荷、光伏、储能方式、合同阶段，先形成一个可讨论的项目画像。</p>
          </article>
          <article class="step-card">
            <span class="step-num">02 / 做体检</span>
            <h3>把风险变成清单</h3>
            <p>${riskRules.length} 项规则覆盖权属、EMC、储能、并网、安全、数据、争议等关键点。</p>
          </article>
          <article class="step-card">
            <span class="step-num">03 / 算收益</span>
            <h3>比较三种配储方案</h3>
            <p>不配储、自建储能、共享储能，同一套参数下看 NPV、回收期和年现金流。</p>
          </article>
          <article class="step-card">
            <span class="step-num">04 / 看合同</span>
            <h3>把要点带进谈判</h3>
            <p>屋顶租赁、EMC、共享储能、保密合作协议的要点模板和关键条款库。</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section section-soft">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">WHAT YOU GET</span>
          <h2>四个模块，围绕签约前的真实决策。</h2>
          <p>不是一份泛泛的合同模板包，而是把风险、收益和合同条款放在同一张桌子上。</p>
        </div>
        <div class="feature-grid">
          <article class="feature-card">
            <div class="feature-icon">${icon('shield')}</div>
            <h3>合规体检</h3>
            <p>用结构化问卷识别权属、EMC、共享储能、并网、安全、数据等风险，输出红黄绿分级和下一步动作。</p>
          </article>
          <article class="feature-card">
            <div class="feature-icon">${icon('file')}</div>
            <h3>合同工坊</h3>
            <p>屋顶租赁、EMC、共享储能、保密合作协议的要点模板，附关键条款清单和律师审核提示。</p>
          </article>
          <article class="feature-card">
            <div class="feature-icon">${icon('chart')}</div>
            <h3>收益测算</h3>
            <p>用简化模型比较不配储、自建储能、共享储能的 NPV、回收期和年现金流，快速形成讨论底稿。</p>
          </article>
          <article class="feature-card">
            <div class="feature-icon">${icon('layers')}</div>
            <h3>履约风控</h3>
            <p>后续可扩展节点提醒、证照/付款清单和争议证据管理；当前原型先把签约前的风险与收益跑通。</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section">
      <div class="container">
        <div class="section-head">
          <span class="eyebrow">WHO IT IS FOR</span>
          <h2>给需要把配储项目谈清楚的人。</h2>
          <p>同一个问题，不同角色的视角不一样；储合通先把共同的事实和条款语言建立起来。</p>
        </div>
        <div class="audience-grid">
          <article class="audience-card">
            <span class="audience-label">01 / 工商业业主</span>
            <h3>签约前先把风险看清楚</h3>
            <p>屋顶能不能租、合同签多长、收益怎么分、风险谁来担，用一份体检把这些事摆到桌面上。</p>
          </article>
          <article class="audience-card">
            <span class="audience-label">02 / EPC 与能源服务公司</span>
            <h3>用标准化工具缩短沟通</h3>
            <p>把散落在每个项目里的合同条款、风险清单和收益测算，变成可复用的项目材料。</p>
          </article>
          <article class="audience-card">
            <span class="audience-label">03 / 共享储能运营商</span>
            <h3>把容量、调用和分配写清楚</h3>
            <p>容量租赁、服务费、调用优先级、收益分配和退出机制，提前在合同里对齐。</p>
          </article>
        </div>
      </div>
    </section>

    <section class="section-tight">
      <div class="container">
        <div class="cta-band">
          <div>
            <h2>先拿一个示例项目试试。</h2>
            <p>不用登录，不用填真实企业信息。把风险体检和收益测算走一遍，看看它能不能帮你把问题问清楚。</p>
          </div>
          <div class="cta-actions">
            <button class="btn btn-light" type="button" data-action="sample">试用示例项目</button>
            <a class="btn btn-ghost" style="border-color: rgba(247,244,236,.35); color: #f7f4ec" href="#/templates">看合同模板</a>
          </div>
        </div>
        <div class="callout callout-warn" style="margin-top: 20px">
          ${icon('alert')}
          <div><strong>当前为演示原型。</strong>风险规则和合同模板为演示草案，需由专业律师复核；收益测算为简化模型，未考虑融资、税收、衰减、限电等复杂因素，不构成法律意见或投资建议。</div>
        </div>
      </div>
    </section>
  `;
}

/* ------------------------------------------------------------------ */
/* Risk assessment                                                     */
/* ------------------------------------------------------------------ */

function renderRiskItem(rule) {
  const answer = state.answers[rule.id];
  const options = ['yes', 'no', 'unsure'];
  return `
    <fieldset class="risk-item" data-risk-item="${esc(rule.id)}">
      <legend>
        <span class="risk-id">${esc(rule.id)}</span>
        <span class="risk-question">${esc(rule.question)}</span>
      </legend>
      <p class="risk-hint">${esc(rule.hint)}</p>
      <div class="radio-row">
        ${options
          .map(
            (value) => `
              <label class="radio-option">
                <input type="radio" name="risk-${esc(rule.id)}" value="${value}" data-rule="${esc(rule.id)}" ${answer === value ? 'checked' : ''} />
                <span>${signLabels[value]}</span>
              </label>
            `
          )
          .join('')}
      </div>
      <p class="risk-evidence">建议准备：${esc(rule.evidence)}</p>
    </fieldset>
  `;
}

function renderRiskQuestions() {
  const rules = getApplicableRules(state.project);
  const categories = [];
  for (const rule of rules) {
    if (!categories.includes(rule.category)) categories.push(rule.category);
  }
  return categories
    .map((category) => {
      const items = rules.filter((rule) => rule.category === category);
      return `
        <div class="risk-category-block">
          <h3 class="risk-category-title">${esc(category)}</h3>
          ${items.map(renderRiskItem).join('')}
        </div>
      `;
    })
    .join('');
}

function updateAssessmentProgress() {
  const rules = getApplicableRules(state.project);
  const answered = rules.filter((rule) => ['yes', 'no', 'unsure'].includes(state.answers[rule.id])).length;
  const percent = rules.length ? Math.round((answered / rules.length) * 100) : 0;
  const text = document.getElementById('riskProgressText');
  const bar = document.getElementById('riskProgressBar');
  const count = document.getElementById('riskCountLabel');
  if (text) text.textContent = `已答 ${answered} / ${rules.length}`;
  if (bar) bar.style.width = `${percent}%`;
  if (count) count.textContent = `共 ${rules.length} 项`;
}

function updateProjectSummary() {
  const name = document.getElementById('projectSummaryName');
  const stage = document.getElementById('projectSummaryStage');
  const storage = document.getElementById('projectSummaryStorage');
  const role = document.getElementById('projectSummaryRole');
  if (name) name.textContent = state.project.name || '未命名项目';
  if (stage) stage.textContent = state.project.stage || '—';
  if (storage) storage.textContent = storageLabel(state.project.storageType);
  if (role) role.textContent = state.project.role || '—';
}

function refreshRiskQuestions() {
  const container = document.getElementById('riskQuestions');
  if (container) container.innerHTML = renderRiskQuestions();
  updateAssessmentProgress();
  updateProjectSummary();
}

function renderAssessment() {
  const project = state.project;
  return `
    ${pageHead(
      'RISK CHECK',
      '先把项目风险看清楚',
      '回答一组结构化问题，生成一份可保存、可打印的风险体检报告。答案只保存在你的浏览器里，不需要登录。'
    )}
    <div class="container assessment-layout">
      <form class="card form-card" id="assessmentForm" autocomplete="off" novalidate>
        <h2>项目概况</h2>
        <p class="form-caption">先用几个字段建立项目画像；不确定的信息可以留空，后面在访谈或尽调中补齐。</p>

        <div class="form-grid">
          <label class="field field-full">
            <span class="field-label">项目名称</span>
            <input data-field="name" value="${esc(project.name || '')}" placeholder="例如：某制造园区 1 MW 屋顶光伏 + 500 kWh 储能" />
            <small>可以使用匿名/代称，不需要写真实企业名称。</small>
          </label>
          <label class="field">
            <span class="field-label">所在地区</span>
            <input data-field="region" value="${esc(project.region || '')}" placeholder="例如：江苏 · 苏州" />
          </label>
          <label class="field">
            <span class="field-label">项目阶段</span>
            <select data-field="stage">
              ${option('考虑中', '考虑中', project.stage)}
              ${option('已签约', '已签约', project.stage)}
              ${option('在建', '在建', project.stage)}
              ${option('已投运', '已投运', project.stage)}
            </select>
          </label>
          <label class="field">
            <span class="field-label">你的角色</span>
            <select data-field="role">
              ${option('工商业业主', '工商业业主', project.role)}
              ${option('EPC/能源服务公司', 'EPC/能源服务公司', project.role)}
              ${option('共享储能运营商', '共享储能运营商', project.role)}
              ${option('其他', '其他', project.role)}
            </select>
          </label>
          <label class="field">
            <span class="field-label">储能方式</span>
            <select data-field="storageType" id="storageType">
              ${option('none', '暂不配储', project.storageType)}
              ${option('self', '自建储能', project.storageType)}
              ${option('shared', '共享储能', project.storageType)}
            </select>
            <small>切换后，下面的储能相关风险问题会自动调整。</small>
          </label>
          <label class="field">
            <span class="field-label">年用电量（kWh）</span>
            <input data-field="annualLoad" type="number" min="0" inputmode="numeric" value="${esc(project.annualLoad ?? '')}" placeholder="例如 5000000" />
          </label>
          <label class="field">
            <span class="field-label">光伏装机（kW）</span>
            <input data-field="pvCapacity" type="number" min="0" inputmode="numeric" value="${esc(project.pvCapacity ?? '')}" placeholder="例如 1000" />
          </label>
        </div>

        <div class="risk-head">
          <div>
            <span class="eyebrow">CHECKLIST</span>
            <h2>风险清单</h2>
          </div>
          <span class="muted small" id="riskCountLabel">共 0 项</span>
        </div>
        <div id="riskQuestions">${renderRiskQuestions()}</div>

        <div class="form-error" id="formError" role="alert"></div>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">${icon('shield')} 生成风险报告</button>
          <button class="btn btn-ghost" type="button" data-action="sample">载入示例</button>
          <button class="btn btn-ghost" type="button" id="resetAssessment">清空</button>
        </div>
      </form>

      <aside class="assessment-side">
        <div class="side-card card">
          <h3>当前项目</h3>
          <div class="summary-row"><span>项目</span><span id="projectSummaryName">${esc(project.name || '未命名项目')}</span></div>
          <div class="summary-row"><span>阶段</span><span id="projectSummaryStage">${esc(project.stage || '—')}</span></div>
          <div class="summary-row"><span>储能</span><span id="projectSummaryStorage">${storageLabel(project.storageType)}</span></div>
          <div class="summary-row"><span>角色</span><span id="projectSummaryRole">${esc(project.role || '—')}</span></div>
        </div>
        <div class="side-card card">
          <h3>体检进度</h3>
          <div class="progress"><div class="progress-bar" id="riskProgressBar"></div></div>
          <div class="progress-label"><span id="riskProgressText">已答 0 / 0</span><span>本地保存</span></div>
        </div>
        <div class="side-card card">
          <h3>答题提示</h3>
          <ul class="side-list">
            <li>如果不确定，选“不确定”，系统会按风险项提示，不要空着。</li>
            <li>这里只做风险识别，不替代律师对具体合同的意见。</li>
            <li>不收集姓名、手机号、企业合同等敏感信息。</li>
          </ul>
        </div>
      </aside>
    </div>
  `;
}

function mountAssessment() {
  const form = document.getElementById('assessmentForm');
  if (!form) return;
  const errorEl = document.getElementById('formError');

  refreshRiskQuestions();

  form.addEventListener('input', handleAssessmentChange);
  form.addEventListener('change', handleAssessmentChange);

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const rules = getApplicableRules(state.project);
    const missing = rules.filter((rule) => !['yes', 'no', 'unsure'].includes(state.answers[rule.id]));

    form.querySelectorAll('.risk-item.is-missing').forEach((node) => node.classList.remove('is-missing'));

    if (missing.length > 0) {
      if (errorEl) {
        errorEl.textContent = `还有 ${missing.length} 个问题没有回答。请补充，或选择“不确定”。`;
        errorEl.classList.add('is-visible');
      }
      missing.forEach((rule) => {
        form.querySelector(`[data-risk-item="${rule.id}"]`)?.classList.add('is-missing');
      });
      form.querySelector(`[data-risk-item="${missing[0].id}"]`)?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      return;
    }

    if (errorEl) {
      errorEl.textContent = '';
      errorEl.classList.remove('is-visible');
    }
    state.project.name = (state.project.name || '').trim() || '未命名项目';
    state.assessment = evaluateRisk(state.project, state.answers);
    saveProject();
    saveAnswers();
    saveAssessment();
    location.hash = '#/risk';
  });

  document.getElementById('resetAssessment')?.addEventListener('click', () => {
    state.project = { ...defaultProject };
    state.answers = {};
    state.assessment = null;
    saveProject();
    saveAnswers();
    saveAssessment();
    render();
    showToast('已清空当前项目');
  });
}

function handleAssessmentChange(event) {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  if (target.id === 'storageType') {
    state.project.storageType = target.value;
    state.assessment = null;
    saveProject();
    saveAssessment();
    refreshRiskQuestions();
    return;
  }

  if (target.dataset.field) {
    state.project[target.dataset.field] = target.value;
    state.assessment = null;
    saveProject();
    saveAssessment();
    updateProjectSummary();
    return;
  }

  if (target.dataset.rule) {
    state.answers[target.dataset.rule] = target.value;
    state.assessment = null;
    saveAnswers();
    saveAssessment();
    updateAssessmentProgress();
  }
}

function loadSampleAndAssess() {
  state.project = { ...sampleProject };
  state.answers = { ...sampleAnswers };
  state.assessment = evaluateRisk(state.project, state.answers);
  saveProject();
  saveAnswers();
  saveAssessment();
  if (location.hash === '#/risk') render();
  else location.hash = '#/risk';
}

/* ------------------------------------------------------------------ */
/* Risk result                                                         */
/* ------------------------------------------------------------------ */

function emptyState(title, description, actions) {
  return `
    <div class="container">
      <div class="card empty-state" style="margin-bottom: 60px">
        <div style="display:flex; justify-content:center; color: var(--brand)">${icon('shield')}</div>
        <h2>${esc(title)}</h2>
        <p>${esc(description)}</p>
        <div class="empty-state-actions">${actions}</div>
      </div>
    </div>
  `;
}

function levelDescription(level) {
  if (level === '高') return '存在高风险项，建议先补充材料或调整条款，再进入签约和收益测算。';
  if (level === '中') return '有若干需要核实的条款，建议逐项确认后再做决策。';
  return '暂未发现明显风险，签约前仍建议律师复核。';
}

function renderRisk() {
  const assessment = state.assessment;
  if (!assessment) {
    return `
      ${pageHead('RISK REPORT', '还没有体检结果', '先完成一次风险体检，结果会显示在这里。')}
      ${emptyState('先完成一次风险体检', '填写项目概况和风险清单后，系统会生成风险分、等级和优先处理事项。', '<a class="btn btn-primary" href="#/assessment">开始风险体检</a>')}
    `;
  }

  const project = assessment.project;
  const topActions = assessment.topActions;
  const triggered = assessment.triggered;

  const riskList = triggered
    .map(
      (risk) => `
        <article class="risk-row">
          <div class="risk-row-head">
            ${severityPill(risk.severity)}
            <span class="mono muted">${esc(risk.id)}</span>
            <span class="risk-cat">${esc(risk.category)}</span>
            ${risk.uncertain ? '<span class="tag">不确定，需核实</span>' : ''}
          </div>
          <h3>${esc(risk.question)}</h3>
          <p>${esc(risk.hint)}</p>
          <p class="evidence">建议准备：${esc(risk.evidence)}</p>
        </article>
      `
    )
    .join('');

  return `
    ${pageHead('RISK REPORT', '风险体检结果', '把模糊的担心变成可处理的清单；先看高风险项，再进入收益测算。')}
    <div class="container">
      <section class="card report-hero">
        <div>
          <span class="eyebrow">PROJECT SNAPSHOT</span>
          <h1>${esc(project.name || '未命名项目')}</h1>
          <div class="report-meta">
            <span class="meta-chip">${esc(project.region || '地区未填')}</span>
            <span class="meta-chip">${esc(project.stage || '阶段未填')}</span>
            <span class="meta-chip">${esc(project.role || '角色未填')}</span>
            <span class="meta-chip">${storageLabel(project.storageType)}</span>
          </div>
          <p class="lead" style="font-size: 15px">${levelDescription(assessment.level)} 已覆盖 ${assessment.applicableCount} 项规则，识别 ${triggered.length} 项风险。</p>
          <div class="hero-actions" style="margin-top: 20px">
            <a class="btn btn-primary" href="#/calculator">${icon('chart')} 去算收益</a>
            <a class="btn btn-ghost" href="#/report">查看 / 打印报告</a>
            <a class="btn btn-ghost" href="#/assessment">重新评估</a>
          </div>
        </div>
        <div class="score-box">
          <div class="score-ring ${levelKey(assessment.level)}" style="--score:${assessment.riskScore}">
            <div class="score-inner"><strong>${assessment.riskScore}</strong><span>风险分</span></div>
          </div>
          <span class="pill pill-${levelClass(assessment.level)}">${assessment.level}风险</span>
        </div>
      </section>

      <div class="stat-grid">
        <div class="stat-card stat-danger"><div class="stat-value">${assessment.counts.high}</div><div class="stat-label">高风险项</div></div>
        <div class="stat-card stat-warn"><div class="stat-value">${assessment.counts.medium}</div><div class="stat-label">中风险项</div></div>
        <div class="stat-card stat-ok"><div class="stat-value">${assessment.counts.low}</div><div class="stat-label">低风险项</div></div>
        <div class="stat-card"><div class="stat-value">${assessment.answeredCount}/${assessment.applicableCount}</div><div class="stat-label">已答规则</div></div>
      </div>

      ${
        topActions.length
          ? `
        <section>
          <div class="section-head">
            <span class="eyebrow">PRIORITY</span>
            <h2>先处理这 ${topActions.length} 件事</h2>
            <p>按当前规则，下面几项最值得优先补充或确认。</p>
          </div>
          <div class="action-grid">
            ${topActions
              .map(
                (risk) => `
                  <article class="action-card sev-${risk.severity}">
                    <div class="action-head">${severityPill(risk.severity)}<span class="mono muted">${esc(risk.id)}</span></div>
                    <h3>${esc(risk.question)}</h3>
                    <p>${esc(risk.hint)}</p>
                    <p class="action-evidence">建议准备：${esc(risk.evidence)}</p>
                  </article>
                `
              )
              .join('')}
          </div>
        </section>
      `
          : `
        <div class="callout" style="margin-bottom: 24px">${icon('check')}<div><strong>未发现明显风险。</strong>这不等于项目没有风险；合同签署前仍建议由律师结合项目文件复核。</div></div>
      `
      }

      <section style="margin-top: 38px">
        <div class="section-head">
          <span class="eyebrow">FULL LIST</span>
          <h2>全部风险项</h2>
          <p>${triggered.length ? `共 ${triggered.length} 项；按高、中、低排序。` : '当前回答下没有触发风险项。'}</p>
        </div>
        ${triggered.length ? `<div class="risk-list">${riskList}</div>` : '<div class="feedback-empty">未发现明显风险，仍建议律师复核。</div>'}
      </section>

      ${
        assessment.evidence.length
          ? `
        <section style="margin-top: 38px">
          <div class="section-head">
            <span class="eyebrow">EVIDENCE</span>
            <h2>建议补充的材料</h2>
            <p>这些材料可以帮助你或律师更快地判断风险，而不是把所有问题都留到签约后。</p>
          </div>
          <div class="chip-row">
            ${assessment.evidence.map((item) => `<span class="chip">${esc(item)}</span>`).join('')}
          </div>
        </section>
      `
          : ''
      }

      <section class="section-tight" style="padding-bottom: 70px">
        <div class="callout callout-warn">
          ${icon('alert')}
          <div><strong>使用边界：</strong>本报告是基于团队规则库的初步风险提示，不构成法律意见。合同条款、权属、并网、安全、税务等事项请由持证律师和专业人员复核。</div>
        </div>
      </section>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/* Economics calculator                                                */
/* ------------------------------------------------------------------ */

function ecoValue(field, percent) {
  const raw = Number(state.ecoInput[field]);
  if (!Number.isFinite(raw)) return '';
  return percent ? String(Number((raw * 100).toFixed(4))) : String(raw);
}

function ecoField(label, field, unit, options = {}) {
  const { percent = false, hint = '', step = 'any', min = '0', max = '' } = options;
  return `
    <label class="field">
      <span class="field-label">${esc(label)}</span>
      <div class="input-unit">
        <input type="number" data-eco="${esc(field)}" ${percent ? 'data-percent="1"' : ''} value="${esc(ecoValue(field, percent))}" step="${esc(step)}" min="${esc(min)}" ${max ? `max="${esc(max)}"` : ''} inputmode="decimal" />
        <span>${esc(unit)}</span>
      </div>
      ${hint ? `<small>${esc(hint)}</small>` : ''}
    </label>
  `;
}

function renderScenarioCards(results) {
  const best = bestScenario(results);
  const definitions = [
    {
      key: 'none',
      title: '不配储',
      note: '只装光伏，不配置储能。',
      footnote: '适合先看光伏本身的自用和上网收益。'
    },
    {
      key: 'self',
      title: '自建储能',
      note: '光伏 + 自建储能，含储能投资。',
      footnote: '储能年净收益 = 吞吐量 ×（零售电价 − 上网电价）− 储能运维。'
    },
    {
      key: 'shared',
      title: '共享储能',
      note: '光伏 + 共享储能，支付服务费。',
      footnote: '储能年净收益 = 吞吐量 ×（零售电价 − 上网电价 − 服务费）。'
    }
  ];

  return definitions
    .map((definition) => {
      const result = results[definition.key];
      return `
        <article class="scenario-card ${best === definition.key ? 'is-best' : ''}">
          <div class="scenario-head">
            <span class="scenario-title">${definition.title}</span>
            ${best === definition.key ? '<span class="best-badge">NPV 最高</span>' : ''}
          </div>
          <div class="scenario-npv ${result.npv < 0 ? 'negative' : ''}">${moneyShort(result.npv)} <span>NPV</span></div>
          <div class="metric-grid">
            <div class="metric"><div class="metric-label">静态回收期</div><div class="metric-value">${paybackText(result.payback)}</div></div>
            <div class="metric"><div class="metric-label">IRR</div><div class="metric-value">${irrText(result.irr)}</div></div>
            <div class="metric"><div class="metric-label">年现金流</div><div class="metric-value">${moneyShort(result.annualCashFlow)}</div></div>
            <div class="metric"><div class="metric-label">初始投资</div><div class="metric-value">${moneyShort(result.initialInvestment)}</div></div>
            <div class="metric"><div class="metric-label">年储能净收益</div><div class="metric-value">${moneyShort(result.storageNet)}</div></div>
            <div class="metric"><div class="metric-label">自用比例</div><div class="metric-value">${pctText(result.selfRatio)}</div></div>
          </div>
          <p class="scenario-note">${definition.note} ${definition.footnote}</p>
        </article>
      `;
    })
    .join('');
}

function ensureEconomics() {
  // 每次进入测算页都用当前参数重算，避免旧版本缓存的结果结构不一致。
  state.ecoResults = calculateAllScenarios(state.ecoInput);
  saveEcoResults();
}

function updateCalculatorResults() {
  const results = calculateAllScenarios(state.ecoInput);
  state.ecoResults = results;
  saveEcoResults();
  const container = document.getElementById('calculatorResults');
  if (container) container.innerHTML = renderScenarioCards(results);
}

function renderCalculator() {
  ensureEconomics();
  return `
    ${pageHead('ECONOMICS', '算一算，配储到底划不划算', '用一组可调整的假设，比较不配储、自建储能、共享储能的粗略经济结果。这是简化模型，不是投资建议。')}
    <div class="container calculator-layout">
      <form class="card calc-form" id="economicsForm" autocomplete="off">
        <h2 style="margin: 0 0 4px; font-size: 22px">测算参数</h2>
        <p class="form-caption">所有参数都可以改；改动后会立即重算右侧结果。演示默认值不是市场报价。</p>

        <div class="calc-group">
          <h3 class="calc-group-title">${icon('chart')} 光伏</h3>
          <div class="form-grid">
            ${ecoField('光伏装机', 'pvCapacity', 'kW')}
            ${ecoField('年等效发电小时', 'pvHours', 'kWh/kW/年')}
            ${ecoField('自用比例', 'selfRatio', '%', { percent: true, step: '1', max: '100', hint: '光伏发电中被本地负荷直接消化的比例。' })}
            ${ecoField('光伏单位投资', 'pvCapexPerW', '元/W')}
            ${ecoField('光伏年运维费率', 'pvOmRate', '%', { percent: true, step: '0.1', max: '100' })}
            ${ecoField('项目年限', 'life', '年', { step: '1', min: '1' })}
          </div>
        </div>

        <div class="calc-group">
          <h3 class="calc-group-title">${icon('shield')} 储能</h3>
          <div class="form-grid">
            ${ecoField('储能容量', 'storageCapacity', 'kWh')}
            ${ecoField('储能单位投资', 'storageCapexPerKwh', '元/kWh')}
            ${ecoField('年循环次数', 'cycles', '次/年')}
            ${ecoField('往返效率', 'efficiency', '%', { percent: true, step: '1', max: '100' })}
            ${ecoField('储能年运维费率', 'storageOmRate', '%', { percent: true, step: '0.1', max: '100' })}
            ${ecoField('共享储能服务费', 'sharedFee', '元/kWh', { hint: '仅在“共享储能”情景中使用。' })}
          </div>
        </div>

        <div class="calc-group">
          <h3 class="calc-group-title">${icon('file')} 电价与财务假设</h3>
          <div class="form-grid">
            ${ecoField('零售/用电价格', 'retailPrice', '元/kWh')}
            ${ecoField('余电上网价格', 'exportPrice', '元/kWh')}
            ${ecoField('折现率', 'discountRate', '%', { percent: true, step: '0.1', max: '100' })}
          </div>
        </div>

        <div class="note-card" style="margin-top: 18px">
          <p class="note" style="margin: 0"><strong>简化假设：</strong>未考虑融资、税收、光伏衰减、储能功率约束、限电、需量电费、绿证/碳收益等；项目年限对光伏和储能采用同一假设。结果仅用于初步沟通和演示。</p>
        </div>
        <div class="form-actions">
          <button class="btn btn-primary" type="submit">${icon('check')} 重新计算</button>
          <button class="btn btn-ghost" type="button" id="resetEco">恢复示例参数</button>
          <a class="btn btn-ghost" href="#/report">查看报告</a>
        </div>
      </form>

      <aside class="calc-results" id="calculatorResults">
        ${renderScenarioCards(state.ecoResults)}
      </aside>
    </div>
  `;
}

function mountCalculator() {
  const form = document.getElementById('economicsForm');
  if (!form) return;

  form.addEventListener('input', (event) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    const field = target.dataset.eco;
    if (!field) return;
    let value = Number(target.value);
    if (!Number.isFinite(value)) value = 0;
    if (target.dataset.percent) value = value / 100;
    state.ecoInput[field] = value;
    saveEcoInput();
    updateCalculatorResults();
  });

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    updateCalculatorResults();
    showToast('结果已更新');
  });

  document.getElementById('resetEco')?.addEventListener('click', () => {
    state.ecoInput = { ...defaultEconomicsInput };
    state.ecoResults = calculateAllScenarios(state.ecoInput);
    saveEcoInput();
    saveEcoResults();
    render();
    showToast('已恢复示例参数');
  });
}

/* ------------------------------------------------------------------ */
/* Templates                                                           */
/* ------------------------------------------------------------------ */

function renderTemplates() {
  return `
    ${pageHead('CONTRACT LAB', '把关键条款带进谈判', '先看要点，再让律师结合具体项目出正式文本。以下都是演示草案，不是法律意见。')}
    <div class="container">
      <div class="callout callout-warn" style="margin-bottom: 24px">
        ${icon('alert')}
        <div><strong>使用提示：</strong>模板为演示要点版草案，正式签署前须由持证律师审核。平台不直接提供律师业务；具体法律意见由合作律师/律所出具。</div>
      </div>
      <div class="template-grid">
        ${templates
          .map(
            (template) => `
              <article class="card template-card">
                <div>
                  <div class="tag-row"><span class="tag">草案</span><span class="tag">需律师审核</span></div>
                  <h3>${esc(template.title)}</h3>
                  <p>${esc(template.description)}</p>
                </div>
                <div class="tag-row">
                  ${template.tags.map((tag) => `<span class="tag">${esc(tag)}</span>`).join('')}
                </div>
                <button class="btn btn-ghost btn-small" type="button" data-template="${esc(template.id)}">${icon('file')} 查看要点</button>
              </article>
            `
          )
          .join('')}
      </div>

      <section style="padding-bottom: 60px">
        <div class="section-head">
          <span class="eyebrow">CLAUSE LIBRARY</span>
          <h2>关键条款库</h2>
          <p>把这些条款逐项对照到合同里，比只看模板标题更有用。</p>
        </div>
        <div class="clause-grid">
          ${clauseLibrary
            .map(
              (clause) => `
                <article class="clause-card">
                  <h3>${esc(clause.title)}</h3>
                  <p>${esc(clause.desc)}</p>
                </article>
              `
            )
            .join('')}
        </div>
      </section>
    </div>
  `;
}

function mountTemplates() {
  document.querySelectorAll('[data-template]').forEach((button) => {
    button.addEventListener('click', () => openTemplateModal(button.dataset.template));
  });
}

/* ------------------------------------------------------------------ */
/* Report                                                              */
/* ------------------------------------------------------------------ */

function renderReport() {
  const assessment = state.assessment;
  if (!assessment) {
    return `
      ${pageHead('PROJECT REPORT', '还没有可生成的报告', '先完成风险体检，再决定是否做收益测算。')}
      ${emptyState('先完成风险体检', '报告会汇总项目概况、风险清单、建议补充材料和收益测算结果。', '<a class="btn btn-primary" href="#/assessment">开始风险体检</a>')}
    `;
  }

  const project = assessment.project;
  const eco = state.ecoResults ? calculateAllScenarios(state.ecoInput) : null;
  const best = eco ? bestScenario(eco) : null;
  const scenarioNames = { none: '不配储', self: '自建储能', shared: '共享储能' };

  const riskRows = assessment.triggered
    .map(
      (risk) => `
        <div class="report-risk">
          <div class="report-risk-head">
            ${severityPill(risk.severity)}
            <span class="mono">${esc(risk.id)}</span>
            <span>${esc(risk.category)}</span>
            ${risk.uncertain ? '<span class="tag">不确定</span>' : ''}
          </div>
          <h3>${esc(risk.question)}</h3>
          <p>${esc(risk.hint)}</p>
          <p>建议准备：${esc(risk.evidence)}</p>
        </div>
      `
    )
    .join('');

  const economicsSection = eco
    ? `
      <section class="report-section">
        <h2>三、收益测算摘要</h2>
        <p>当前参数下，NPV 最高的情景是 <strong>${scenarioNames[best]}</strong>。以下为简化测算结果，单位为人民币。</p>
        <table class="report-table">
          <thead><tr><th>情景</th><th>NPV</th><th>静态回收期</th><th>IRR</th><th>年现金流</th><th>初始投资</th></tr></thead>
          <tbody>
            ${['none', 'self', 'shared']
              .map(
                (key) => `
                  <tr>
                    <td>${scenarioNames[key]}</td>
                    <td>${money(eco[key].npv)}</td>
                    <td>${paybackText(eco[key].payback)}</td>
                    <td>${irrText(eco[key].irr)}</td>
                    <td>${money(eco[key].annualCashFlow)}</td>
                    <td>${money(eco[key].initialInvestment)}</td>
                  </tr>
                `
              )
              .join('')}
          </tbody>
        </table>
        <h3>主要假设</h3>
        <ul>
          <li>光伏：${state.ecoInput.pvCapacity} kW，年等效发电 ${state.ecoInput.pvHours} kWh/kW/年，自用比例 ${pctText(state.ecoInput.selfRatio)}。</li>
          <li>电价：零售 ${state.ecoInput.retailPrice} 元/kWh，余电上网 ${state.ecoInput.exportPrice} 元/kWh。</li>
          <li>储能：${state.ecoInput.storageCapacity} kWh，${state.ecoInput.cycles} 次/年，往返效率 ${pctText(state.ecoInput.efficiency)}。</li>
          <li>财务：折现率 ${pctText(state.ecoInput.discountRate)}，项目年限 ${state.ecoInput.life} 年；共享储能服务费 ${state.ecoInput.sharedFee} 元/kWh。</li>
        </ul>
        <p>以上为简化模型，未考虑融资、税收、衰减、限电、需量电费等；不构成投资建议。</p>
      </section>
    `
    : `
      <section class="report-section">
        <h2>三、收益测算摘要</h2>
        <p>尚未进行收益测算。可以前往收益测算页，比较不配储、自建储能和共享储能的结果。</p>
        <p><a href="#/calculator">前往收益测算 →</a></p>
      </section>
    `;

  return `
    <div class="container">
      <div class="report-toolbar">
        <a class="btn btn-ghost btn-small" href="#/risk">返回风险结果</a>
        <button class="btn btn-primary btn-small" type="button" id="printReport">${icon('file')} 打印 / 另存 PDF</button>
      </div>
      <article class="card report" id="reportContent">
        <header class="report-header">
          <div>
            <div class="report-brand"><span class="brand-mark">储</span>储合通</div>
            <h1 class="report-title">${esc(project.name || '未命名项目')}</h1>
            <p class="small muted" style="margin: 0">工商业分布式光伏配储项目 · 风险与收益报告</p>
          </div>
          <div class="report-date">生成时间：${esc(formatDate())}<br />演示原型 · 不构成法律意见</div>
        </header>

        <section class="report-section">
          <h2>一、项目概况</h2>
          <table class="report-table">
            <tbody>
              <tr><td>项目名称</td><td>${esc(project.name || '未命名项目')}</td></tr>
              <tr><td>地区</td><td>${esc(project.region || '未填写')}</td></tr>
              <tr><td>阶段</td><td>${esc(project.stage || '未填写')}</td></tr>
              <tr><td>角色</td><td>${esc(project.role || '未填写')}</td></tr>
              <tr><td>储能方式</td><td>${storageLabel(project.storageType)}</td></tr>
              <tr><td>年用电量</td><td>${esc(project.annualLoad || '未填写')} kWh</td></tr>
              <tr><td>光伏装机</td><td>${esc(project.pvCapacity || '未填写')} kW</td></tr>
            </tbody>
          </table>
        </section>

        <section class="report-section">
          <h2>二、风险体检摘要</h2>
          <p>风险分 <strong>${assessment.riskScore}</strong> / 100，等级 <strong>${assessment.level}风险</strong>；识别高风险 ${assessment.counts.high} 项、中风险 ${assessment.counts.medium} 项、低风险 ${assessment.counts.low} 项。</p>
          <h3>优先处理</h3>
          ${
            assessment.topActions.length
              ? `<ul>${assessment.topActions.map((risk) => `<li>${esc(risk.question)}（${esc(risk.hint)}；建议准备：${esc(risk.evidence)}）</li>`).join('')}</ul>`
              : '<p>当前回答下未发现明显风险，仍建议律师复核。</p>'
          }
          <h3>全部风险项</h3>
          <div class="report-list">${riskRows || '<p>未发现明显风险。</p>'}</div>
          <h3>建议补充材料</h3>
          <p>${assessment.evidence.length ? assessment.evidence.map((item) => esc(item)).join('；') : '暂无'}</p>
        </section>

        ${economicsSection}

        <section class="report-section">
          <h2>四、下一步建议</h2>
          <ul>
            <li>先处理高风险项：补充权属、授权、保险、结算、终止/移交等材料，再进入签署。</li>
            <li>用收益测算比较自建储能与共享储能，把服务费、调用权和收益分配作为谈判变量。</li>
            <li>合同模板为演示草案，正式签署前请由持证律师结合项目文件审核。</li>
            <li>后续可继续补充实际项目数据、律师意见和试用反馈，更新本报告。</li>
          </ul>
        </section>

        <div class="report-disclaimer">
          <strong>免责声明：</strong>本报告由“储合通”演示原型生成，基于演示规则库和用户输入，不构成法律意见、投资建议或收益承诺。合同、权属、并网、安全、税务等事项请由持证律师和专业人员复核。示例参数仅用于演示，不代表真实市场数据。
        </div>
      </article>
      <div style="height: 60px"></div>
    </div>
  `;
}

function mountReport() {
  document.getElementById('printReport')?.addEventListener('click', () => window.print());
}

/* ------------------------------------------------------------------ */
/* Feedback                                                            */
/* ------------------------------------------------------------------ */

function renderFeedbackList() {
  if (!state.feedbacks.length) {
    return '<div class="feedback-empty">还没有试用反馈。填写左侧表单后，反馈会显示在这里，方便团队整理原型试用记录。</div>';
  }
  return state.feedbacks
    .slice()
    .reverse()
    .map(
      (item) => `
        <article class="feedback-item">
          <div class="feedback-meta">
            <span>${esc(item.role)}</span>
            <span>${esc(item.wouldUse)}</span>
            <span>评分 ${Number(item.rating) || '—'} / 5</span>
            <span>${esc(formatDate(item.createdAt, true))}</span>
          </div>
          <p><strong>最有用的功能：</strong>${esc(item.mostUseful || '未填写')}</p>
          <p><strong>建议：</strong>${esc(item.suggestions || '未填写')}</p>
        </article>
      `
    )
    .join('');
}

function renderFeedback() {
  return `
    ${pageHead('FEEDBACK', '试用反馈', '这是原型试用记录页，不收集姓名和联系方式。你们的真实反馈会帮助团队决定下一步先做什么。')}
    <div class="container feedback-layout">
      <div>
        <div class="callout" style="margin-bottom: 18px">
          ${icon('check')}
          <div><strong>建议试用顺序：</strong>先做一次风险体检，再看收益测算，打开一份合同模板，最后回来填写反馈。整个过程大约 10—15 分钟。</div>
        </div>
        <form class="card feedback-card" id="feedbackForm" autocomplete="off">
          <h2>请告诉我们你的感受</h2>
          <p class="form-caption">按你的真实体验填写即可；没有标准答案。</p>
          <div class="form-grid">
            <label class="field">
              <span class="field-label">你的身份</span>
              <select id="fbRole">
                <option>同学</option>
                <option>教师</option>
                <option>企业人士</option>
                <option>其他</option>
              </select>
            </label>
            <label class="field">
              <span class="field-label">你会用吗？</span>
              <select id="fbWouldUse">
                <option>可能会</option>
                <option>会</option>
                <option>不会</option>
                <option>不确定</option>
              </select>
            </label>
            <label class="field">
              <span class="field-label">整体评分</span>
              <select id="fbRating">
                <option value="5">5 / 5 · 很有用</option>
                <option value="4">4 / 5 · 有用</option>
                <option value="3">3 / 5 · 一般</option>
                <option value="2">2 / 5 · 用处不大</option>
                <option value="1">1 / 5 · 没用</option>
              </select>
            </label>
            <label class="field field-full">
              <span class="field-label">最有用的功能 / 最想保留的功能</span>
              <input id="fbMostUseful" placeholder="例如：风险清单、收益对比、合同模板…" />
            </label>
            <label class="field field-full">
              <span class="field-label">建议 / 最想吐槽的地方</span>
              <textarea id="fbSuggestions" placeholder="哪里看不懂？哪里太麻烦？还缺什么？"></textarea>
            </label>
          </div>
          <div class="form-actions">
            <button class="btn btn-primary" type="submit">${icon('check')} 保存反馈</button>
          </div>
        </form>
      </div>

      <div class="card feedback-card">
        <h2>反馈记录</h2>
        <p class="form-caption">仅保存在当前浏览器，供团队整理试用记录。不会上传到服务器。</p>
        <div class="feedback-list" id="feedbackList">${renderFeedbackList()}</div>
        <div class="form-actions">
          <button class="btn btn-ghost btn-small" type="button" id="exportFeedbacks">${icon('file')} 导出反馈 CSV</button>
        </div>
      </div>
    </div>
  `;
}

function escapeCsv(value) {
  const text = String(value ?? '').replace(/"/g, '""');
  return `"${text}"`;
}

function exportFeedbacks() {
  if (!state.feedbacks.length) {
    showToast('暂无反馈可导出');
    return;
  }
  const header = ['时间', '身份', '是否愿意使用', '评分', '最有用的功能', '建议'];
  const rows = state.feedbacks.map((item) => [
    formatDate(item.createdAt),
    item.role,
    item.wouldUse,
    item.rating,
    item.mostUseful,
    item.suggestions
  ]);
  const csv = `\uFEFF${[header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n')}`;
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = '储合通-试用反馈.csv';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
  showToast('反馈 CSV 已开始下载');
}

function mountFeedback() {
  const form = document.getElementById('feedbackForm');
  if (!form) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    const feedback = {
      id: `FB-${Date.now()}`,
      createdAt: new Date().toISOString(),
      role: document.getElementById('fbRole')?.value || '其他',
      wouldUse: document.getElementById('fbWouldUse')?.value || '不确定',
      rating: Number(document.getElementById('fbRating')?.value) || 3,
      mostUseful: document.getElementById('fbMostUseful')?.value.trim() || '',
      suggestions: document.getElementById('fbSuggestions')?.value.trim() || ''
    };
    state.feedbacks.push(feedback);
    saveFeedbacks();
    render();
    showToast('反馈已保存，谢谢');
  });

  document.getElementById('exportFeedbacks')?.addEventListener('click', exportFeedbacks);
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

function renderAbout() {
  return `
    ${pageHead('ABOUT', '关于储合通', '一个面向工商业分布式光伏配储项目的合规与收益演示原型。')}
    <div class="container prose" style="padding-bottom: 70px">
      <h2>我们想解决什么问题</h2>
      <p>“136号文”之后，新能源上网电量全面进入市场，分布式光伏配储从“政策要求”转向“经济选择”。工商业项目要同时回答：屋顶能不能租、合同怎么签、收益怎么分、风险由谁承担、要不要配储、自建还是共享。</p>
      <p>储合通把这些决策拆成三个可以一起看的东西：<strong>风险体检、合同要点、收益测算</strong>。它不是律师事务所，也不是投资顾问。</p>

      <h2>当前阶段</h2>
      <p>这是团队为第十三届全国大学生能源经济学术创意大赛准备的创新创业演示原型。当前版本先把“填项目—做体检—算收益—看合同—生成报告”的主流程跑通；需求侧以“用户愿意试用”为假设推进，尚未开展企业深度调研。原型中的示例项目、参数和合同模板仅用于演示。</p>

      <h2>使用边界</h2>
      <div class="about-grid">
        <article class="card about-card">
          <h3>不构成法律意见</h3>
          <p>风险规则和合同模板为演示草案，需由持证律师结合具体项目审核。平台不提供诉讼代理、正式法律意见书等律师业务。</p>
        </article>
        <article class="card about-card">
          <h3>不构成投资建议</h3>
          <p>收益测算是简化模型，未考虑融资、税收、衰减、限电等复杂因素，不承诺收益，也不构成投资、融资或交易建议。</p>
        </article>
        <article class="card about-card">
          <h3>数据留在本地</h3>
          <p>本原型不需要登录，项目、答案、测算结果和试用反馈都保存在当前浏览器的 localStorage 中，不会上传到服务器。</p>
        </article>
        <article class="card about-card">
          <h3>持续迭代</h3>
          <p>后续会补充更多风险规则、合同模板、试用反馈和真实的专业人士意见；当前版本是起点，不是终稿。</p>
        </article>
      </div>

      <h2>技术说明</h2>
      <p>这是一个零构建的静态 Web 原型：HTML + CSS + 原生 JavaScript，数据用 JSON/浏览器本地存储。选择它是因为团队可以快速理解、修改和部署，方便在比赛答辩时讲清楚每个功能。</p>

      <h2>团队</h2>
      <p>储合通项目组 · 软件工程专业学生团队。参赛作品按大赛要求匿名提交；本页不展示学校、姓名和指导教师信息。</p>

      <h2>免责声明</h2>
      <p>本原型仅用于学生竞赛和产品验证，不构成任何法律、投资、财务或税务意见。涉及具体项目，请咨询持证律师、注册会计师或相关专业人员。</p>
    </div>
  `;
}

/* ------------------------------------------------------------------ */
/* Routing                                                             */
/* ------------------------------------------------------------------ */

const routes = {
  home: renderHome,
  assessment: renderAssessment,
  risk: renderRisk,
  calculator: renderCalculator,
  templates: renderTemplates,
  report: renderReport,
  feedback: renderFeedback,
  about: renderAbout
};

const ROUTE_NAMES = Object.keys(routes);

function getRoute() {
  const raw = location.hash.replace(/^#\/?/, '').split('?')[0];
  return ROUTE_NAMES.includes(raw) ? raw : 'home';
}

function render() {
  const route = getRoute();
  document.title = PAGE_TITLES[route] || PAGE_TITLES.home;
  app.innerHTML = shell(route, routes[route]());
  closeModal();
  window.scrollTo(0, 0);

  if (route === 'assessment') mountAssessment();
  if (route === 'calculator') mountCalculator();
  if (route === 'templates') mountTemplates();
  if (route === 'report') mountReport();
  if (route === 'feedback') mountFeedback();
}

document.addEventListener('click', (event) => {
  const target = event.target;
  if (!(target instanceof HTMLElement)) return;

  const sampleButton = target.closest('[data-action="sample"]');
  if (sampleButton) {
    event.preventDefault();
    loadSampleAndAssess();
    return;
  }

  const downloadButton = target.closest('[data-download-template]');
  if (downloadButton) {
    downloadTemplate(downloadButton.dataset.downloadTemplate);
    return;
  }

  if (target.closest('[data-close-modal]') || target.classList.contains('modal-backdrop')) {
    closeModal();
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && modalRoot.innerHTML) closeModal();
});

window.addEventListener('hashchange', render);

if (!location.hash) location.hash = '#/home';
render();
