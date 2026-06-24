/**
 * 生成冻结版静态演示站 demo/index.html（全页面 1:1 复制，无后端）
 * 运行: node scripts/build-frozen-demo.mjs
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(__dirname, '..');
const postsJsonRaw = fs.readFileSync(path.join(root, 'src/mock/unifiedPosts.json'), 'utf8');
const postsJson = JSON.parse(postsJsonRaw);
const posts = postsJson.posts.filter(p => p.platform !== 'Facebook');

function readIfExists(rel) {
  const p = path.join(root, rel);
  return fs.existsSync(p) ? fs.readFileSync(p, 'utf8') : '';
}
function b64IfExists(rel) {
  const p = path.join(root, rel);
  return fs.existsSync(p) ? fs.readFileSync(p).toString('base64') : '';
}
const screenshotB64 = b64IfExists('preview-screenshot.png');
const i18nZh = readIfExists('src/i18n/messages/zh.ts');
const i18nEn = readIfExists('src/i18n/messages/en.ts');
const cockpitDemo = readIfExists('src/mock/cockpitDemo.ts');

// ---------- 热词（仅英文，与 hotWords.ts 一致） ----------
const STOP = new Set(['the','a','an','and','or','to','in','of','for','on','with','at','by','from','is','are','was','were','this','that','it','be','will','has','have','had','not','but','they','you','your','we','our','his','her','its','their','as','if','so','can','may']);
const URL_NOISE = new Set(['http','https','www','com','org','net','co','io','cn','uk','us','gov','edu','html','htm','php','amp','utm','ref','share','watch','video','posts','lnkd','bit','ly','tco','me','id','url','link','linkedin','youtube','facebook','twitter','tiktok','instagram','google']);
const SHORT_ALLOW = new Set(['ai','ev','lp','dc','ac','uk','us']);
const CJK = /[\u4e00-\u9fff\u3400-\u4dbf\uf900-\ufaff\u3000-\u303f\uff00-\uffef]+/g;

function stripUrls(t) {
  return t.replace(/https?:\/\/\S+/gi,' ').replace(/\bwww\.\S+/gi,' ').replace(/\b[a-z0-9-]+(?:\.[a-z0-9-]+)+\S*/gi,' ').replace(/\bt\.co\/\S+/gi,' ');
}
function isEnWord(w) {
  if (!w || !/^[a-z]+$/.test(w)) return false;
  if (STOP.has(w) || URL_NOISE.has(w)) return false;
  if (/^\d+$/.test(w)) return false;
  if (w.length < 3) return w.length === 2 && SHORT_ALLOW.has(w);
  if (/^\d+[a-z]*$/.test(w) && w.length <= 4) return false;
  if (/^[bcdfghjklmnpqrstvwxyz]{3,}$/.test(w)) return false;
  return true;
}
function extractHotWords(title) {
  return stripUrls(title || '').replace(CJK,' ').toLowerCase().split(/[^a-z]+/).filter(isEnWord);
}
function buildWordCloud(list) {
  const m = {};
  for (const p of list) {
    for (const w of extractHotWords(p.title)) {
      m[w] = (m[w] || 0) + 1;
    }
  }
  return Object.entries(m).sort((a,b)=>b[1]-a[1]).slice(0,60).map(([name,value])=>({name,value,category:'content'}));
}

const wordCloud = buildWordCloud(posts);
const platformStats = {};
for (const p of posts) {
  platformStats[p.platform] = (platformStats[p.platform] || 0) + 1;
}
const totalPosts = posts.length;
const topPlatform = Object.entries(platformStats).sort((a,b)=>b[1]-a[1])[0]?.[0] || 'LinkedIn';
const topPct = Math.round((platformStats[topPlatform] / totalPosts) * 1000) / 10;

function esc(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function fmtNum(n) {
  if (n == null || n === 0) return '—';
  if (n >= 10000) return (n/1000).toFixed(1)+'k';
  return String(n);
}
function eng(p) {
  const m = p.metrics || {};
  return (m.views||0)+(m.likes||0)+(m.comments||0)+(m.shares||0)+(m.reposts||0);
}
function pfColor(pf) {
  return {YouTube:'#ff0000',X:'#1d9bf0',TikTok:'#000',Google:'#4285f4',LinkedIn:'#0a66c2'}[pf]||'#999';
}
function levelClass(lv) {
  return ['lv1','lv2','lv3','lv4'][Math.min(Math.max((lv||4)-1,0),3)] || 'lv4';
}
function levelLabel(lv) { return lv && lv < 4 ? `L${lv}` : 'L4'; }

const collectPosts = posts.slice(0, 5).map((p,i)=>({...p, region:['东南亚','北美','欧洲','拉美','中东'][i%5], category:['B 商业交通','C 储能与电力','A 新能源乘用车','D 产业观察','E 循环经济'][i%5], level:[4,4,3,4,3][i%5]}));
const batchId = '2026-06-22 #0515';
const topPosts = [...posts].sort((a,b)=>eng(b)-eng(a)).slice(0,10);

const riskAlerts = posts.filter(p=>/recall|fire|thermal|risk|召回|起火|热失控/i.test(p.title)).slice(0,12);
if (riskAlerts.length < 5) {
  posts.slice(0,8).forEach((p,i)=>{ if(!riskAlerts.find(r=>r.id===p.id)) riskAlerts.push({...p, level:[2,3,3,4,4,4,4,4][i], riskType:['Policy','Thermal','Recall','Industry'][i%4], reason:'AI graded from monitoring corpus (demo frozen snapshot).'}); });
}

const SAMPLE_REPORT = `过去两周海外社媒上与固态电池、储能招标相关的讨论明显升温，LinkedIn 与 YouTube 上的专业解读帖转发率高于 X 上的短评。

· 北美：BESS 项目并网与 IRA 补贴讨论并存，机构账号引用频次上升。
· 欧洲：电池回收与碳足迹合规仍是高频词，政策类帖文互动偏低但引用价值高。
· 东南亚：商用车 electrification 与充电基础设施仍是本地语种混合传播的主线。

建议优先跟进 solid state / LFP cost curve 两条叙事线，用 LinkedIn 长文 + YouTube 深度解读组合触达 B 端受众。`;

const SAMPLE_STRATEGY = `围绕 #SolidStateBattery 标签，建议在 LinkedIn 发布「技术路线对比 + OEM 时间表」长帖，引用监测库中 3 条高互动英文源帖作背书。

TikTok 侧可做 45 秒「固态 vs 液态」对比口播，开头 3 秒用「Why solid-state still matters in 2026」钩子。

节奏：每周 2 条 LinkedIn + 1 条 YouTube Shorts，避免与 lithium price 纯财经号抢同一时段。`;

const SAMPLE_TOPIC = `TikTok 选题方案 · Solid State Battery

1. 开头：「固态电池量产到底卡在哪一步？」—— 用一张简化分层结构图（无需品牌露出）
2. 中间：三个 misconception（续航、成本、安全），每条 15 秒
3. 结尾：引导评论区选「你最关心哪一点」，为下一期储能话题预热

参考监测帖文中 CATL / Toyota 相关英文讨论，避免中文口播以符合出海账号定位。`;

const SAMPLE_SCRIPT = `[TikTok · 60s 脚本 · Solid State Battery]

0-3s 钩子：画面字幕 "Solid state is NOT here yet — here's why"
3-15s：点出三大瓶颈（电解质、界面、量产良率），配监测库热词 lithium / solid
15-40s：用一个具体场景（冬季续航 + 快充）讲用户感知差异
40-55s：不站队 OEM，只给「观察清单」：看谁先公布 GWh 级产线
55-60s CTA：Follow for weekly EV battery brief · 评论区扣 SS 获取术语表`;

// ---------- CSS（合并各 Vue 页面 scoped 样式 + global） ----------
const CSS = fs.readFileSync(path.join(__dirname, 'frozen-demo.css'), 'utf8');

function sidebar(active) {
  const nav = [
    {g:null, items:[['home','🏠','首页']]},
    {g:'工作流', items:[['content-search','🔍','内容检索'],['data-library','🗂️','内容库'],['settings','⚙️','系统设置']]},
    {g:'BATTERY SOCIAL', items:[['trend-radar','📡','趋势雷达'],['content-opportunity','💡','内容机会'],['topic-recommendation','🎯','选题推荐'],['content-production','✍️','内容生产'],['risk-alert','⚠️','风险预警'],['account-distribution','📤','账号分发']]},
  ];
  return `<aside class="sidebar">
    <div class="sidebar__brand"><div class="sidebar__logo"><svg viewBox="0 0 32 32" fill="none"><path d="M16 2L28 9v14L16 30 4 23V9L16 2z" fill="url(#g)"/><path d="M12 10h8l-1 12h-6L12 10z" fill="#fff" fill-opacity="0.95"/><defs><linearGradient id="g" x1="4" y1="2" x2="28" y2="30"><stop stop-color="#5B9FED"/><stop offset="1" stop-color="#2563EB"/></linearGradient></defs></svg></div><span class="sidebar__name">BatterySee AI</span></div>
    <nav class="sidebar__nav">${nav.map(block=>`<div class="sidebar__group-block">${block.g?`<div class="sidebar__group-title">${block.g}</div>`:''}${block.items.map(([id,icon,label])=>`<button class="sidebar__item${active===id?' active':''}" data-page="${id}"><span class="sidebar__item-icon">${icon}</span>${label}</button>`).join('')}</div>`).join('')}</nav>
    <div class="sidebar__footer"><button type="button" class="sidebar__lang"><span>🌐</span><span>English</span></button><span class="sidebar__version">MVP v1.0</span></div>
  </aside>`;
}

function chatbar(pageLabel) {
  return `<div class="chat-bar"><div class="chat-bar__input-row"><input class="chat-bar__input" readonly placeholder="在${pageLabel}提问，例如：本周固态电池热点怎么跟进？" /><button class="chat-bar__send" type="button"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8l12-6-4 12-2-4-6-2z" fill="currentColor"/></svg></button></div><p class="chat-bar__hint">BatterySee Agent · 基于监测库真实数据 · 切换页面对话仍保留 · 偏好见「系统设置」</p></div>`;
}

function flowStrip(active) {
  const steps = ['trend-radar','content-opportunity','topic-recommendation','content-production','risk-alert','account-distribution'];
  const labels = { 'trend-radar':'趋势雷达','content-opportunity':'内容机会','topic-recommendation':'选题推荐','content-production':'内容生产','risk-alert':'风险预警','account-distribution':'账号分发' };
  return `<div class="flow-strip">${steps.map((id,i)=>`<span class="flow-strip__step${active===id?' active':''}">${labels[id]}</span>${i<steps.length-1?'<span class="flow-strip__arrow">→</span>':''}`).join('')}</div>`;
}

function statCards3(items) {
  return `<div class="stat-cards">${items.map(it=>`<div class="stat-card"><div class="stat-card__label">${esc(it.label)}</div><div class="stat-card__value">${esc(it.value)}</div>${it.sub?`<div class="stat-card__sub">${esc(it.sub)}</div>`:''}${it.bars?`<div class="stat-card__bars">${it.bars.map(b=>`<div class="bar-row"><span class="bar-name">${esc(b.name)}</span><div class="bar-track"><div class="bar-fill" style="width:${b.pct}%;background:${b.color}"></div></div><span class="bar-pct">${b.pct}%</span></div>`).join('')}</div>`:''}</div>`).join('')}</div>`;
}

function postTableRows(list, cols) {
  return list.map(p=>{
    const m = p.metrics||{};
    if (cols==='search') return `<tr><td><span class="pf-tag">${esc(p.platform)}</span></td><td>${esc(p.region||'—')}</td><td class="cat">${esc(p.category||'—')}</td><td class="title-cell" title="${esc(p.title)}">${esc(p.title)}</td><td class="num">${fmtNum(m.views)}</td><td class="num">${fmtNum(m.likes)}</td><td class="num">${fmtNum(m.shares||m.reposts)}</td><td class="num">${fmtNum(m.comments)}</td><td><span class="level-tag ${levelClass(p.level)}">${levelLabel(p.level)}</span></td><td><a href="${esc(p.link)}" target="_blank" rel="noopener" class="link">打开</a></td></tr>`;
    if (cols==='library') return `<tr><td class="chk"><input type="checkbox" disabled /></td><td><span class="tag">${esc(p.platform)}</span></td><td>${esc(p.region||'—')}</td><td class="cat">${esc(p.category||'—')}</td><td class="title" title="${esc(p.title)}">${esc(p.title)}</td><td class="num">${fmtNum(m.views)}</td><td class="num">${fmtNum(m.likes)}</td><td class="batch">${esc(p.batch||'—')}</td><td class="actions"><a href="${esc(p.link)}" target="_blank" class="link">打开</a><button class="link-btn" disabled>编辑</button><button class="link-del" disabled>删除</button></td></tr>`;
    return `<tr><td><span class="platform-tag" style="background:${pfColor(p.platform)}22;color:${pfColor(p.platform)}">${esc(p.platform)}</span></td><td class="title-cell" title="${esc(p.title)}">${esc(p.title)}</td><td><span class="category-tag">${esc(p.category||'—')}</span></td><td class="muted">${(p.publishedAt||'').slice(5,10).replace('-','/')||'—'}</td><td class="num">${fmtNum(eng(p))}</td></tr>`;
  }).join('');
}

function pageHome() {
  const mods = [['trend-radar','📡','趋势雷达'],['content-opportunity','💡','内容机会'],['topic-recommendation','🎯','选题推荐'],['content-production','✍️','内容生产'],['risk-alert','⚠️','风险预警'],['account-distribution','📤','账号分发']];
  return `<div id="page-home" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">首页 · 驾驶舱总览</h1><p class="page-header__subtitle">趋势发现 → 内容机会 → 选题推荐 → 内容生产 → 风险预警 → 账号分发</p></div>${flowStrip('')}
  <div class="module-grid">${mods.map(([id,ic,nm])=>`<button class="module-card" data-goto="${id}"><span class="module-card__icon">${ic}</span><span class="module-card__name">${nm}</span><span class="module-card__hint">点击进入模块</span></button>`).join('')}</div>
  <div class="info-card"><h3>平台说明</h3><ul><li>左侧「内容检索」在系统设置配置 Key，选标签与检索词，点击「立即采集」</li><li>「系统设置」可更换大模型 API Key 与模型</li><li>上云后使用 docker compose up 一键启动，无需分别开前后端</li></ul></div></div>`;
}

function pageContentSearch() {
  return `<div id="page-content-search" class="page-view generic-page">
  <div class="page-header"><h1 class="page-header__title">内容检索 · 四平台直采</h1><p class="page-header__subtitle">地区 + 类别 + 检索词，多方向一次采集；本批结果在此展示，全部数据见「内容库」</p></div>
  <div class="content-search">
    <div class="diag-bar"><span class="diag-title">连接自检</span><span class="diag-light ok"><i></i> 本地 API</span><span class="diag-light ok"><i></i> 大模型（deepseek-chat）</span><span class="diag-light ok"><i></i> 平台 Key 4/4</span><button class="btn-ghost diag-refresh" disabled>重新自检</button></div>
    <div class="card"><h3>检索采集</h3><p class="hint">每条检索 = 地区 + 类别 + 检索词。中文词会自动扩展英文同义检索；结果按相关性 + 热度过滤，并自动剔除删帖、无效与打不开的内容。采集 Key 在「系统设置」配置；全部历史数据请到「内容库」管理。</p>
      <div class="platform-row"><span class="platform-label">目标平台</span><div class="platform-chips">${['YouTube','X','TikTok','LinkedIn'].map(p=>`<span class="chip active">${p}</span>`).join('')}</div></div>
      <div class="field-row compact"><div class="field"><label>每平台条数</label><input value="5" readonly /></div><div class="field"><label>时间范围（天）</label><input value="15" readonly /></div></div>
      <div class="mode-tabs"><span class="mode-tab active">多行检索</span><span class="mode-tab">批量粘贴</span></div>
      <div class="rows-wrap"><div class="rows-head"><span>启用</span><span>地区</span><span>类别</span><span>检索词</span><span></span></div>
        <div class="search-row"><label class="en-check"><input type="checkbox" checked disabled /></label><select disabled><option>东南亚</option></select><select disabled><option>B 商业交通</option></select><input value="固态电池" readonly /><button class="btn-icon" disabled>×</button></div>
        <div class="search-row"><label class="en-check"><input type="checkbox" checked disabled /></label><select disabled><option>北美</option></select><select disabled><option>C 储能与电力</option></select><input value="BESS grid storage" readonly /><button class="btn-icon" disabled>×</button></div>
      </div>
      <button class="btn-trigger" disabled>立即采集 (2 个启用方向)</button>
      <p class="success">本批采集 5 条（新增 5），AI 已定级 5 条（见风险预警），已剔除打不开与删帖内容，仅保留可用结果</p>
    </div>
    <div class="card"><h3>采集摘要 · ${batchId}</h3><div class="result-summary">合计 5 条 · 新增 5 · 更新 0 · <span>AI 定级 5 条</span></div>
      <div class="result-platforms"><div class="result-pf"><span class="rp-name">LinkedIn</span><span class="rp-count">5 条</span></div></div></div>
    <div class="card posts-card"><div class="posts-head"><div class="posts-head-left"><h3>本批采集内容（${collectPosts.length} 条）</h3><span class="batch-tag">批次 ${batchId}</span></div><div class="posts-actions"><button class="btn-ghost" disabled>导出 CSV</button><button class="btn-danger" disabled>删除本批</button></div></div>
      <div class="table-scroll"><table class="posts-table"><thead><tr><th>平台</th><th>地区</th><th>类别</th><th>标题</th><th>阅读</th><th>点赞</th><th>转发</th><th>评论</th><th>风险</th><th>链接</th></tr></thead><tbody>${postTableRows(collectPosts,'search')}</tbody></table></div>
    </div>
  </div></div>`;
}

function pageDataLibrary() {
  const slice = posts;
  return `<div id="page-data-library" class="page-view generic-page">
  <div class="page-header"><h1 class="page-header__title">内容库 · 数据管理</h1><p class="page-header__subtitle">采集与手动导入的内容统一存储在此，可查询、编辑、删除或批量导入</p></div>
  <div class="toolbar card"><div class="toolbar-left"><button class="btn-primary" disabled>新增一条</button><button class="btn-ghost" disabled>下载导入模板</button><button class="btn-ghost" disabled>导入 CSV</button><button class="btn-ghost" disabled>导出 CSV</button><button class="btn-danger" disabled>删除选中 (0)</button></div><div class="toolbar-meta">共 ${totalPosts} 条</div></div>
  <div class="card filters"><select disabled><option>全部平台</option></select><select disabled><option>全部地区</option></select><input readonly placeholder="批次号" /><input readonly placeholder="搜索标题 / 作者 / 链接…" /><button class="btn-ghost" disabled>筛选</button></div>
  <div class="card table-card"><div class="table-scroll"><table class="data-table"><thead><tr><th class="chk"><input type="checkbox" disabled /></th><th>平台</th><th>地区</th><th>类别</th><th>标题</th><th>阅读</th><th>点赞</th><th>批次</th><th>操作</th></tr></thead><tbody>${postTableRows(slice,'library')}</tbody></table></div>
  <div class="pager"><button class="btn-ghost" disabled>上一页</button><span>1 / ${Math.ceil(totalPosts/50)}</span><button class="btn-ghost" disabled>下一页</button></div></div></div>`;
}

function pageTrendRadar() {
  const bars = Object.entries(platformStats).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([name,c])=>({name,pct:Math.round(c/totalPosts*1000)/10,color:pfColor(name)}));
  return `<div id="page-trend-radar" class="page-view active trend-page">
  <div class="trend-page__header"><h1 class="page-title">趋势雷达 · 五维社媒分析</h1><div class="header-actions"><button class="refresh-btn" disabled>刷新数据</button><span class="sync-badge"><span class="dot"></span>已加载 ${totalPosts} 条 · 四平台直采</span></div></div>
  ${statCards3([
    {label:'监测帖文数（当前周期）',value:totalPosts,sub:'基于当前监测数据库中与电池行业相关的动态'},
    {label:'平台分布',value:topPlatform,sub:`Top 平台占比 ${topPct}%`,bars},
    {label:'综合指数',value:'72 / 100',sub:'受众 · 传播 · 互动 · 品牌 · 覆盖 五维加权'},
  ])}
  <div class="trend-page__main"><div class="trend-page__workspace">
    <div class="control-panel"><div class="control-section"><label class="control-label">分析周期</label><div class="pill-group"><span class="pill">7 天</span><span class="pill active">14 天</span><span class="pill">30 天</span></div></div>
      <div class="control-section"><label class="control-label">监测特定话题（可选）</label><input class="topic-input" value="solid state battery" readonly /></div>
      <button class="generate-btn" disabled><span>✨</span>生成雷达分析报告</button>
      <div class="radar-wrap"><div class="dashboard-card"><div class="dashboard-card__title">五维雷达图</div><div class="dashboard-card__body"><div id="chart-radar" class="chart-container"></div></div></div></div>
    </div>
    <div class="report-panel"><div class="report-panel__header"><h3>AI 趋势分析报告</h3><span class="report-status done">分析完成</span></div>
      <div class="metric-row"><div class="metric-chip"><span class="metric-val">68</span><span class="metric-name">受众关注度</span></div><div class="metric-chip"><span class="metric-val">42</span><span class="metric-name">内容传播力</span></div><div class="metric-chip"><span class="metric-val">55</span><span class="metric-name">用户互动性</span></div><div class="metric-chip"><span class="metric-val">61</span><span class="metric-name">品牌影响力</span></div><div class="metric-chip"><span class="metric-val">75</span><span class="metric-name">监测覆盖度</span></div></div>
      <div class="report-body"><pre class="report-text">${esc(SAMPLE_REPORT)}</pre></div></div>
  </div>
  <aside class="widgets"><div class="widget-card"><div class="widget-card__header"><h4 class="widget-card__title">数据资产</h4></div><ul class="widget-card__list"><li>SQLite 本地帖子库</li><li>RapidAPI 四平台采集</li><li>四平台直采入库</li></ul></div>
    <div class="widget-card"><div class="widget-card__header"><h4 class="widget-card__title">AI 服务</h4><span class="widget-card__status"><span class="dot"></span>运行中</span></div><ul class="widget-card__list"><li>DeepSeek 趋势分析报告</li><li>选题 / 脚本 / 营销策略</li><li>底部 BatterySee Agent</li></ul></div>
    <div class="widget-card"><div class="widget-card__header"><h4 class="widget-card__title">驾驶舱模块</h4></div><ul class="widget-card__list"><li>趋势雷达 · 内容机会 · 选题推荐</li><li>内容生产 · 风险预警（看板）</li><li>账号分发 · 矩阵人设匹配</li></ul></div></aside></div>
  <div class="filter-bar"><div class="filter-group"><span class="filter-label">时间</span><div class="filter-btns"><span class="filter-btn active">全部</span><span class="filter-btn">近7天</span><span class="filter-btn">近14天</span><span class="filter-btn">近30天</span></div></div>
    <div class="filter-group"><span class="filter-label">平台</span><div class="platform-list">${['YouTube','X','TikTok','Google','LinkedIn'].map(p=>`<span class="platform-chip"><span class="dot" style="background:${pfColor(p)}"></span>${p}</span>`).join('')}</div></div>
    <div class="filter-group"><span class="filter-label">类别</span><button class="dropdown-trigger">全部 ▾</button></div>
    <div class="search-box"><svg width="14" height="14" viewBox="0 0 14 14" fill="none"><circle cx="6" cy="6" r="5" stroke="#6B7280" stroke-width="1.5"/><path d="M10 10L13 13" stroke="#6B7280" stroke-width="1.5"/></svg><input placeholder="搜索标题…" readonly /></div>
    <button class="reset-btn" disabled>重置</button><span class="filter-count">${totalPosts} 条结果</span></div>
  <div class="wordcloud-section"><div class="dashboard-card"><div class="dashboard-card__title">热点词云<span class="legend"><span class="legend__item"><span class="legend__dot legend__dot--audience"></span>受众标签</span><span class="legend__item"><span class="legend__dot legend__dot--content"></span>内容标签</span><span class="legend__item"><span class="legend__dot legend__dot--region"></span>区域标签</span></span></div><div class="dashboard-card__body"><div id="chart-wordcloud" class="chart-container"></div></div></div></div>
  <button class="details-toggle" disabled>收起更多图表 ▲</button>
  <div class="details-section"><div class="details-row details-row--2"><div class="dashboard-card"><div class="dashboard-card__title">平台占比</div><div class="dashboard-card__body"><div id="chart-pie" class="chart-container"></div></div></div><div class="dashboard-card"><div class="dashboard-card__title">情感趋势</div><div class="dashboard-card__body"><div id="chart-sentiment" class="chart-container"></div></div></div></div>
    <div class="details-row details-row--2"><div class="dashboard-card"><div class="dashboard-card__title">热点话题 Top 10</div><div class="dashboard-card__body"><div class="hot-topics">${topPosts.map((p,i)=>`<div class="topic-item"><div class="topic-item__rank" style="color:${i<3?'#FF4D4F':'#9CA3AF'}">${i+1}</div><div><div class="topic-item__name">${esc(p.title.length>42?p.title.slice(0,42)+'…':p.title)}</div><div class="topic-item__meta"><span>${eng(p).toLocaleString()} 声量</span><span class="topic-item__change">↑ ${Math.round(100-i*8)}%</span></div><div class="topic-item__bar"><div class="topic-item__bar-positive" style="width:60%"></div><div class="topic-item__bar-neutral" style="width:20%"></div><div class="topic-item__bar-negative" style="width:20%"></div></div></div></div>`).join('')}</div></div></div>
    <div class="dashboard-card table-card"><div class="post-table-wrapper"><div class="table-header"><h3 class="title">帖子明细</h3><span class="count">共 ${totalPosts} 条 · 冻结快照全量展示</span></div><div class="table-scroll"><table class="post-table"><thead><tr><th>平台</th><th>标题</th><th>分类</th><th>日期</th><th>热度</th></tr></thead><tbody>${postTableRows(posts,'radar')}</tbody></table></div></div></div></div></div></div>`;
}

function pageOpportunity() {
  return `<div id="page-content-opportunity" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">内容机会 · 热点话题识别</h1><p class="page-header__subtitle">点击词云标签，AI 实时生成营销策略</p></div>${flowStrip('content-opportunity')}
  <div class="wordcloud-section"><div class="dashboard-card"><div class="dashboard-card__title">热点词云</div><div class="dashboard-card__body"><div id="chart-wordcloud-opp" class="chart-container"></div></div></div></div>
  <div class="dual-panel"><div class="panel-card"><h3>AI 营销策略</h3><div class="strategy-card"><div class="strategy-card__tag">#SolidStateBattery</div><pre class="strategy-card__text">${esc(SAMPLE_STRATEGY)}</pre><button class="btn-primary" disabled>采纳到 Idea 库</button></div><p class="panel-note">采纳后可到「选题推荐 / 内容生产」继续</p></div>
  <div class="panel-card"><h3>Idea 策略库 <span class="badge">1</span></h3><ul class="idea-list"><li>#SolidStateBattery · 围绕标签，建议在 LinkedIn 发布「技术路线对比…</li></ul></div></div></div>`;
}

function pageTopic() {
  return `<div id="page-topic-recommendation" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">选题推荐 · 分平台选题</h1></div>${flowStrip('topic-recommendation')}
  ${statCards3([{label:'生成选题',value:1,sub:'选题方案'},{label:'Idea',value:'Solid State',sub:'Solid State Battery · 固态电池量产进展'},{label:'目标平台',value:'4',sub:'TikTok / YouTube / X / LinkedIn'}])}
  <div class="topic-bar"><label>Idea</label><input class="topic-input" value="Solid State Battery · 固态电池量产进展" readonly /></div>
  <div class="platform-tabs">${['TikTok','YouTube','X','LinkedIn'].map(p=>`<span class="tab${p==='TikTok'?' active':''}">${p}</span>`).join('')}</div>
  <div class="split-panel"><div class="config-card"><h3>TikTok · 目标平台</h3><div class="field"><label>参考角度</label><textarea rows="3" readonly>面向北美年轻车主，强调续航与安全认知差</textarea></div><button class="btn-primary" disabled>生成选题</button></div>
  <div class="preview-card"><h3>选题方案</h3><pre class="preview-text">${esc(SAMPLE_TOPIC)}</pre></div></div></div>`;
}

function pageProduction() {
  return `<div id="page-content-production" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">内容生产 · 排期与剪辑规划</h1></div>${flowStrip('content-production')}
  ${statCards3([{label:'Idea 策略库',value:1,sub:'Idea'},{label:'目标平台',value:'TikTok',sub:'脚本预览'},{label:'生成脚本',value:'✓',sub:'Pick platform & topic…'}])}
  <div class="workspace"><div class="col"><h3>Idea 策略库</h3><div class="idea-card active"><div class="idea-card__title">Solid State Battery 海外传播策略</div><div class="idea-card__tags"><span>TikTok</span><span>YouTube</span></div></div></div>
  <div class="col"><h3>目标平台</h3><div class="field"><label>目标平台</label><div class="pills">${['TikTok','YouTube','X','Facebook','LinkedIn'].filter(p=>p!=='Facebook').map(p=>`<span class="pill${p==='TikTok'?' active':''}">${p}</span>`).join('')}</div></div><div class="field"><label>参考素材 / 角度</label><textarea rows="4" readonly>监测库热词 solid / lithium；避免中文口播</textarea></div><button class="btn-generate" disabled>✨ 生成脚本</button></div>
  <div class="col"><h3>脚本预览</h3><pre class="preview-text">${esc(SAMPLE_SCRIPT)}</pre><p class="note">采纳后可到「选题推荐 / 内容生产」继续</p></div></div></div>`;
}

function pageRisk() {
  const cats = [{id:'fire',label:'Battery Fire',zh:'电池起火',color:'#ef4444',count:1},{id:'thermal',label:'Thermal Runaway',zh:'热失控',color:'#f97316',count:2},{id:'recall',label:'Recall',zh:'召回事件',color:'#eab308',count:1},{id:'policy',label:'Policy Change',zh:'政策变化',color:'#3b82f6',count:3},{id:'controversy',label:'Industry Controversy',zh:'行业争议',color:'#8b5cf6',count:2}];
  return `<div id="page-risk-alert" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">风险预警 · 舆情分级监测</h1><p class="page-header__subtitle">采集完成后自动 AI 定级；L1-L3 事件在此展示</p></div>${flowStrip('risk-alert')}
  <div class="toolbar"><button class="btn-refresh" disabled>刷新</button></div>
  ${statCards3([{label:'L1 紧急',value:0,sub:'24h 内响应'},{label:'L2 高',value:2,sub:'48h 内评估'},{label:'L3 中',value:8,sub:'本周跟进'},{label:'L4 低',value:12,sub:'归档观察'}])}
  <div class="risk-grid">${cats.map(c=>`<div class="risk-card" style="--accent:${c.color}"><div class="risk-card__count">${c.count}</div><div class="risk-card__label">${c.label}</div><div class="risk-card__zh">${c.zh}</div></div>`).join('')}</div>
  <div class="alert-panel"><div class="alert-panel__header"><h3>风险事件列表</h3><span class="badge">${riskAlerts.length} 条结果</span></div>
  <div class="alert-list">${riskAlerts.map(a=>`<div class="alert-item"><span class="lv" style="border-color:${['#ef4444','#f97316','#eab308','#6b7280'][Math.min((a.level||4)-1,3)]};color:${['#ef4444','#f97316','#eab308','#6b7280'][Math.min((a.level||4)-1,3)]}">L${a.level||4}</span><div class="body"><div class="title">${esc(a.title)}</div><div class="meta">${esc(a.platform)} · ${esc(a.region||'—')} · ${esc(a.category||'—')}${a.riskType?' · '+esc(a.riskType):''}</div>${a.reason?`<div class="reason">${esc(a.reason)}</div>`:''}</div><a href="${esc(a.link)}" target="_blank" class="open">打开</a></div>`).join('')}</div></div>
  <div class="level-legend">${['L1 紧急','L2 高','L3 中','L4 低'].map((lv,i)=>`<span class="level-tag" style="border-color:${['#ef4444','#f97316','#eab308','#6b7280'][i]};color:${['#ef4444','#f97316','#eab308','#6b7280'][i]}">${lv}</span>`).join('')}</div></div>`;
}

function pageAccount() {
  const personas = [
    {id:'ev-owner',name:'成熟电动车车主',desc:'已有 EV 使用经验，关注续航、充电、电池衰减与换电',platforms:['YouTube','X','TikTok'],regions:'北美 / 欧洲 / 东南亚',match:true},
    {id:'biz-energy',name:'工商业用能管理者',desc:'工厂/园区/商超储能、峰谷电价、BESS 项目 ROI',platforms:['LinkedIn','YouTube','X'],regions:'北美 / 欧洲 / 拉美',match:true},
    {id:'ridehail',name:'网约车司机',desc:'营运车辆补能、换电、电池租赁与日常成本',platforms:['TikTok','X','LinkedIn'],regions:'东南亚 / 拉美 / 中东',match:false},
    {id:'family-buyer',name:'家庭购车决策者',desc:'首购/换购家庭用车，安全、价格、品牌口碑',platforms:['YouTube','TikTok','LinkedIn'],regions:'北美 / 欧洲 / 大洋洲',match:false},
    {id:'esg-corp',name:'企业可持续关注者',desc:'ESG 报告、碳中和承诺、供应链绿色转型',platforms:['LinkedIn','X','YouTube'],regions:'欧洲 / 北美 / 中东',match:false},
    {id:'outdoor-power',name:'户外/移动能源用户',desc:'便携电源、露营、离网场景、户外设备供电',platforms:['TikTok','YouTube','LinkedIn'],regions:'北美 / 大洋洲 / 东南亚',match:false},
  ];
  return `<div id="page-account-distribution" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">账号分发 · 方向人设匹配</h1><p class="page-header__subtitle">按传播方向拟定人设，辅助选题与平台匹配（演示前端，不做真实发布）</p></div>${flowStrip('account-distribution')}
  <div class="topic-row"><label>当前选题</label><input class="topic-input" value="拉美储能项目招标与 BESS 部署趋势" readonly /><button class="btn-primary" disabled>自动匹配</button></div>
  <div class="layout"><div class="account-list"><h3>传播方向 · 人设矩阵</h3><p class="hint">以下为按方向拟定的人设模板，用于演示选题与平台匹配逻辑。</p>
  ${personas.map(a=>`<div class="account-card${a.match?' matched':''}"><div class="account-card__head"><span class="name">${a.name}</span>${a.match?'<span class="match-tag">✓</span>':''}</div><div class="account-card__persona">${a.desc}</div><div class="account-card__platforms">${a.platforms.map(p=>`<span>${p}</span>`).join('')}</div><div class="account-card__audience">适用地区：${a.regions}</div></div>`).join('')}</div>
  <div class="match-panel"><h3>匹配结果</h3><div class="match-result"><p class="summary">拉美储能项目招标与 BESS 部署趋势 · 2 条结果</p><ul><li>工商业用能管理者 → LinkedIn / YouTube / X</li><li>成熟电动车车主 → YouTube / X / TikTok</li></ul></div></div></div></div>`;
}

function pageSettings() {
  return `<div id="page-settings" class="page-view generic-page"><div class="page-header"><h1 class="page-header__title">系统设置</h1><p class="page-header__subtitle">大模型、采集 Key、Agent Skills — 修改后自动保存</p></div>
  <div class="save-bar"><span class="save-tag ok">已保存</span></div>
  <div class="card"><div class="card-head"><h3>大模型配置</h3><button class="btn-ghost sm" disabled>添加模型</button></div><p class="hint">支持多模型配置档，切换后立即生效。API Key 仅保存在本地服务端，不会上传到第三方。</p>
  <div class="llm-card active"><div class="llm-card-head"><label class="radio"><input type="radio" checked disabled /><span>当前使用</span></label><div class="llm-actions"><select class="preset-select" disabled><option>选择预设</option></select><button class="btn-ghost sm" disabled>测试连接</button></div></div>
  <div class="field-row"><div class="field"><label>显示名称</label><input value="DeepSeek 默认" readonly /></div><div class="field"><label>模型 ID</label><input value="deepseek-chat" readonly /></div></div>
  <div class="field"><label>API 地址</label><input value="https://api.deepseek.com" readonly /></div><div class="field"><label>API Key</label><input type="password" value="sk-••••••••••••" readonly /></div><p class="test-msg ok">可用</p></div></div>
  <div class="card"><h3>采集来源 · RapidAPI Key</h3><p class="hint">四平台各自独立 Key；留空则不覆盖已有 Key。保存后可在内容检索页测试采集。</p>
  ${['YouTube','X','TikTok','LinkedIn'].map(p=>`<div class="key-row"><span class="key-name">${p}</span><input type="password" value="••••••••••••" readonly /><button class="btn-ghost sm" disabled>测试</button><span class="key-test ok">✓ 已配置</span></div>`).join('')}</div>
  <div class="card"><h3>Agent Skills / 长期记忆</h3><p class="hint">写入后会在全局对话中作为偏好与背景知识引用。</p><textarea rows="2" class="skill-input" readonly placeholder="例如：输出风格偏简洁；优先引用英文源帖；出海场景避免中文词云…"></textarea>
  <ul class="memory-list"><li><textarea rows="2" class="skill-edit" readonly>报告输出用纯文本段落，禁止 Markdown 标题壳。</textarea><button class="link-del" disabled>删除</button></li></ul></div></div>`;
}

const CHAT_LABELS = {home:'首页', 'content-search':'内容检索', 'data-library':'内容库', 'trend-radar':'趋势雷达', 'content-opportunity':'内容机会', 'topic-recommendation':'选题推荐', 'content-production':'内容生产', 'risk-alert':'风险预警', 'account-distribution':'账号分发', settings:'系统设置'};

function frozenArchiveBlock() {
  const prettyPosts = JSON.stringify({ generatedAt: postsJson.generatedAt, total: posts.length, platforms: platformStats, posts }, null, 2);
  const refImg = screenshotB64
    ? `<figure class="frozen-ref"><img alt="趋势雷达界面参考截图" src="data:image/png;base64,${screenshotB64}" width="1280" loading="lazy"/></figure>`
    : '';
  return `<section class="frozen-archive" aria-hidden="true">
${refImg}
<script type="application/json" id="frozen-posts-pretty">${prettyPosts.replace(/<\//g, '<\\/')}<\/script>
<script type="text/plain" id="frozen-unifiedPosts-raw">${postsJsonRaw.replace(/<\//g, '<\\/')}<\/script>
<script type="text/plain" id="frozen-i18n-zh">${i18nZh.replace(/<\//g, '<\\/')}<\/script>
<script type="text/plain" id="frozen-i18n-en">${i18nEn.replace(/<\//g, '<\\/')}<\/script>
<script type="text/plain" id="frozen-cockpit-demo">${cockpitDemo.replace(/<\//g, '<\\/')}<\/script>
</section>`;
}

const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8"/><meta name="viewport" content="width=device-width,initial-scale=1"/>
<title>BatterySee AI · 冻结演示（静态）</title>
<script src="https://cdn.jsdelivr.net/npm/echarts@5.5.1/dist/echarts.min.js"><\/script>
<script src="https://cdn.jsdelivr.net/npm/echarts-wordcloud@2.1.0/dist/echarts-wordcloud.min.js"><\/script>
<style>${CSS}</style>
</head>
<body>
<div class="app-shell">
${sidebar('trend-radar')}
<div class="app-shell__main">
<main class="app-shell__content">
${pageHome()}
${pageContentSearch()}
${pageDataLibrary()}
${pageTrendRadar()}
${pageOpportunity()}
${pageTopic()}
${pageProduction()}
${pageRisk()}
${pageAccount()}
${pageSettings()}
</main>
<div id="chatbar-wrap">${chatbar('趋势雷达')}</div>
</div>
</div>
${frozenArchiveBlock()}
<script type="application/json" id="demo-data">${JSON.stringify({posts,wordCloud,platformStats,totalPosts})}<\/script>
<script>
const DEMO=JSON.parse(document.getElementById('demo-data').textContent);
const CHAT=${JSON.stringify(CHAT_LABELS)};
const charts=[];
function pfColor(p){return {YouTube:'#ff0000',X:'#1d9bf0',TikTok:'#000',Google:'#4285f4',LinkedIn:'#0a66c2'}[p]||'#999';}
function wcData(arr){return arr.map(d=>({name:d.name,value:d.value,textStyle:{color:d.category==='audience'?'#4A90D9':'#52C41A'}}));}
function initCharts(){
  const r=echarts.init(document.getElementById('chart-radar'));
  r.setOption({radar:{indicator:[{name:'受众关注度',max:100},{name:'内容传播力',max:100},{name:'用户互动性',max:100},{name:'品牌影响力',max:100},{name:'监测覆盖度',max:100}],shape:'polygon',splitNumber:5,center:['50%','52%'],radius:'65%',axisName:{color:'#4B5563',fontSize:11},splitLine:{lineStyle:{color:'#E5E7EB'}},splitArea:{areaStyle:{color:['rgba(74,144,217,0.02)','rgba(74,144,217,0.05)']}},axisLine:{lineStyle:{color:'#E5E7EB'}}},series:[{type:'radar',data:[{value:[68,42,55,61,75],areaStyle:{color:'rgba(74,144,217,0.25)'},lineStyle:{color:'#4A90D9',width:2},itemStyle:{color:'#4A90D9'},symbolSize:6}]}]});
  charts.push(r);
  const w=echarts.init(document.getElementById('chart-wordcloud'));
  w.setOption({series:[{type:'wordCloud',shape:'circle',left:'center',top:'center',width:'90%',height:'90%',sizeRange:[14,56],rotationRange:[-30,30],rotationStep:15,gridSize:8,drawOutOfBound:false,textStyle:{fontFamily:'sans-serif',fontWeight:'bold'},data:wcData(DEMO.wordCloud)}]});
  charts.push(w);
  const wo=document.getElementById('chart-wordcloud-opp');
  if(wo){const c=echarts.init(wo);c.setOption({series:[{type:'wordCloud',shape:'circle',left:'center',top:'center',width:'90%',height:'90%',sizeRange:[14,56],rotationRange:[-30,30],gridSize:8,data:wcData(DEMO.wordCloud)}]});charts.push(c);}
  const p=echarts.init(document.getElementById('chart-pie'));
  p.setOption({legend:{orient:'horizontal',bottom:0,icon:'circle',itemWidth:8,itemHeight:8,textStyle:{color:'#4B5563',fontSize:12}},series:[{type:'pie',radius:['40%','62%'],center:['50%','42%'],itemStyle:{borderRadius:6,borderColor:'#fff',borderWidth:2},label:{show:true,formatter:'{b}\\n{d}%',color:'#4B5563',fontSize:11},data:Object.entries(DEMO.platformStats).map(([name,value])=>({name,value,itemStyle:{color:pfColor(name)}}))}]});
  charts.push(p);
  const s=echarts.init(document.getElementById('chart-sentiment'));
  const dates=['06-10','06-11','06-12','06-13','06-14','06-15','06-16','06-17','06-18'];
  s.setOption({legend:{bottom:0,icon:'roundRect',itemWidth:12,itemHeight:4,textStyle:{color:'#4B5563',fontSize:12}},grid:{left:'3%',right:'4%',bottom:'12%',top:'5%',containLabel:true},xAxis:{type:'category',data:dates,boundaryGap:false,axisLine:{lineStyle:{color:'#E5E7EB'}},axisLabel:{color:'#6B7280',fontSize:11}},yAxis:{type:'value',axisLine:{show:false},axisTick:{show:false},splitLine:{lineStyle:{color:'#F3F4F6'}},axisLabel:{color:'#6B7280',fontSize:11}},series:[{name:'正面',type:'line',data:[3,5,4,6,5,8,7,9,8],smooth:true,lineStyle:{color:'#52C41A',width:2},itemStyle:{color:'#52C41A'},areaStyle:{color:'rgba(82,196,26,0.15)'}},{name:'负面',type:'line',data:[1,2,1,2,2,3,2,2,3],smooth:true,lineStyle:{color:'#FF4D4F',width:2},itemStyle:{color:'#FF4D4F'},areaStyle:{color:'rgba(255,77,79,0.12)'}},{name:'中性',type:'line',data:[2,3,3,4,3,4,4,5,4],smooth:true,lineStyle:{color:'#909399',width:2},itemStyle:{color:'#909399'},areaStyle:{color:'rgba(144,147,153,0.1)'}}]});
  charts.push(s);
}
function showPage(id){
  document.querySelectorAll('.page-view').forEach(p=>p.classList.remove('active'));
  document.querySelectorAll('.sidebar__item').forEach(b=>b.classList.remove('active'));
  const page=document.getElementById('page-'+id);
  const btn=document.querySelector('.sidebar__item[data-page="'+id+'"]');
  if(page)page.classList.add('active');
  if(btn)btn.classList.add('active');
  document.getElementById('chatbar-wrap').innerHTML=\`<div class="chat-bar"><div class="chat-bar__input-row"><input class="chat-bar__input" readonly placeholder="在\${CHAT[id]||id}提问，例如：本周固态电池热点怎么跟进？" /><button class="chat-bar__send" type="button"><svg width="16" height="16" viewBox="0 0 16 16"><path d="M2 8l12-6-4 12-2-4-6-2z" fill="currentColor"/></svg></button></div><p class="chat-bar__hint">BatterySee Agent · 基于监测库真实数据 · 切换页面对话仍保留 · 偏好见「系统设置」</p></div>\`;
  setTimeout(()=>charts.forEach(c=>c&&c.resize()),50);
}
document.querySelectorAll('.sidebar__item,[data-goto]').forEach(el=>{
  el.addEventListener('click',()=>showPage(el.dataset.page||el.dataset.goto));
});
window.addEventListener('resize',()=>charts.forEach(c=>c&&c.resize()));
initCharts();
<\/script>
</body></html>`;

const outDir = path.join(root, 'demo');
fs.mkdirSync(outDir, { recursive: true });
const outPath = path.join(outDir, 'index.html');
fs.writeFileSync(outPath, html, 'utf8');
fs.copyFileSync(outPath, path.join(root, 'demo.html'));
const size = fs.statSync(outPath).size;
const mb = size / 1024 / 1024;
console.log(`Written ${outPath} (${mb.toFixed(2)} MB)`);
console.log(`Also copied to demo.html`);
if (mb < 1) console.warn(`WARN: output < 1 MB (${mb.toFixed(2)} MB) — check embedded archive/screenshot`);
