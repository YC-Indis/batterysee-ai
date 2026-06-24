<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue';
import { fetchDiagnostics, type Diagnostics } from '../../api/diagnostics';
import { fetchSearchPresets, syncSearchPresets } from '../../api/searchPresets';
import { fetchSettings } from '../../api/settings';
import { apiHealthState, openApiModal } from '../../store/apiHealth';
import { SEARCH_CATEGORIES, type SearchCategoryCode } from '../../constants/searchCategories';
import { SEARCH_REGIONS, type SearchRegion } from '../../constants/regions';
import { collectJobState, launchCollect, clearCollectDisplay } from '../../store/collectJob';
import { showQuotaModal } from '../../store/quotaModal';
import type { CollectResult } from '../../api/collect';
import { deletePostsBatch, exportPosts } from '../../api/posts';
import { loadPosts } from '../../store/dashboard';
import type { UnifiedPost } from '../../types/post';
import { useI18n } from '../../i18n';
import { categoryOptions, regionLabel, regionOptions } from '../../i18n/display';

import { COLLECT_PLATFORMS } from '../../constants/platforms';

const { t } = useI18n();
const regionOpts = computed(() => regionOptions());
const categoryOpts = computed(() => categoryOptions());

const PLATFORM_OPTIONS = COLLECT_PLATFORMS;

interface SearchRow {
  id: number;
  region: SearchRegion;
  categoryCode: SearchCategoryCode;
  keyword: string;
  enabled: boolean;
}

let rowSeq = 2;
let saveTimer: ReturnType<typeof setTimeout> | null = null;
let skipSave = false;

const diag = ref<Diagnostics | null>(null);
const keyStatus = ref<Record<string, { set: boolean }>>({});

const mode = ref<'rows' | 'bulk'>('rows');
const searchRows = ref<SearchRow[]>([
  { id: 1, region: '北美', categoryCode: 'C', keyword: '', enabled: true },
]);
const bulkRaw = ref('');
const form = ref({
  platforms: [...COLLECT_PLATFORMS] as string[],
  topN: 5,
  days: 15,
});

const collecting = computed(
  () => collectJobState.status === 'pending' || collectJobState.status === 'running',
);
const collectProgress = computed(() => collectJobState.progress);
const error = ref('');
const success = ref('');
const postFilter = ref({ platform: '', region: '' });
const exportBusy = ref(false);
const deleteBusy = ref(false);

const result = computed(() => collectJobState.result);
const collectedPosts = computed(() => {
  if (collectJobState.collectedPosts.length) return collectJobState.collectedPosts;
  return collectJobState.result?.posts ?? [];
});

const currentBatch = computed(() => result.value?.batch || '');

const keysReadyCount = computed(
  () => PLATFORM_OPTIONS.filter(p => keyStatus.value[p]?.set).length,
);
const keysTotal = PLATFORM_OPTIONS.length;

const filteredPosts = computed(() => {
  let list = collectedPosts.value;
  if (postFilter.value.platform) {
    list = list.filter(p => p.platform === postFilter.value.platform);
  }
  if (postFilter.value.region) {
    list = list.filter(p => p.region === postFilter.value.region);
  }
  return list;
});

function categoryLabel(code: SearchCategoryCode) {
  return SEARCH_CATEGORIES.find(c => c.code === code)?.label ?? code;
}

function codeFromCategoryLabel(label: string): SearchCategoryCode {
  const found = SEARCH_CATEGORIES.find(c => c.label === label || c.code === label);
  return (found?.code ?? 'C') as SearchCategoryCode;
}

function addRow() {
  searchRows.value.push({
    id: rowSeq++,
    region: '北美',
    categoryCode: 'C',
    keyword: '',
    enabled: true,
  });
}

function removeRow(id: number) {
  searchRows.value = searchRows.value.filter(r => r.id !== id);
  if (!searchRows.value.length) {
    addRow();
  }
}

async function loadPresets() {
  try {
    const items = await fetchSearchPresets();
    if (!items.length) return;
    skipSave = true;
    searchRows.value = items.map(p => ({
      id: rowSeq++,
      region: (SEARCH_REGIONS.includes(p.region as SearchRegion) ? p.region : '北美') as SearchRegion,
      categoryCode: codeFromCategoryLabel(p.category),
      keyword: p.keyword,
      enabled: p.enabled,
    }));
    skipSave = false;
  } catch {
    /* 首次无条目 */
  }
}

function scheduleSavePresets() {
  if (skipSave || mode.value !== 'rows') return;
  if (saveTimer) clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { void savePresetsNow(); }, 800);
}

async function savePresetsNow() {
  const items = searchRows.value
    .filter(r => r.keyword.trim())
    .map((r, i) => ({
      region: r.region,
      category: categoryLabel(r.categoryCode),
      keyword: r.keyword.trim(),
      enabled: r.enabled,
      sortOrder: i,
    }));
  if (!items.length) return;
  try {
    await syncSearchPresets(items);
  } catch {
    /* 静默：API 未就绪时不阻断采集 */
  }
}

watch(searchRows, scheduleSavePresets, { deep: true });

function parseBulkLine(line: string): { region: string; label: string; query: string } | null {
  const trimmed = line.trim();
  if (!trimmed) return null;
  let region = '北美';
  let categoryCode: SearchCategoryCode = 'C';
  let query = trimmed;

  const tabParts = trimmed.split(/\t|\|/);
  if (tabParts.length >= 3) {
    region = tabParts[0].trim();
    const cat = tabParts[1].trim();
    query = tabParts.slice(2).join(' ').trim();
    const found = SEARCH_CATEGORIES.find(
      c => c.code === cat.toUpperCase() || c.label === cat || c.name === cat,
    );
    if (found) categoryCode = found.code;
    return { region, label: categoryLabel(categoryCode), query };
  }

  const tokens = trimmed.split(/\s+/);
  if (tokens.length >= 3 && SEARCH_REGIONS.includes(tokens[0] as SearchRegion)) {
    region = tokens[0];
    const catTok = tokens[1].toUpperCase();
    if ('ABCDEF'.includes(catTok[0])) {
      categoryCode = catTok[0] as SearchCategoryCode;
      query = tokens.slice(2).join(' ');
    } else {
      query = tokens.slice(1).join(' ');
    }
    return { region, label: categoryLabel(categoryCode), query };
  }

  if (trimmed.length >= 2 && 'ABCDEF'.includes(trimmed[0].toUpperCase())) {
    categoryCode = trimmed[0].toUpperCase() as SearchCategoryCode;
    query = trimmed.slice(2).trim();
  }
  return { region, label: categoryLabel(categoryCode), query };
}

function buildItems() {
  if (mode.value === 'bulk') {
    return bulkRaw.value
      .split('\n')
      .map(parseBulkLine)
      .filter((it): it is NonNullable<typeof it> => !!it && !!it.query)
      .map(it => ({ region: it.region, label: it.label, query: it.query }));
  }
  return searchRows.value
    .filter(r => r.enabled && r.keyword.trim())
    .map(r => ({
      region: r.region,
      label: categoryLabel(r.categoryCode),
      query: r.keyword.trim(),
    }));
}

async function refreshDiagnostics() {
  try {
    diag.value = await fetchDiagnostics();
  } catch {
    diag.value = null;
  }
}

async function loadKeyStatus() {
  try {
    const s = await fetchSettings();
    keyStatus.value = s.platform_keys || {};
  } catch {
    keyStatus.value = {};
  }
}

function togglePlatform(p: string) {
  const set = new Set(form.value.platforms);
  if (set.has(p)) set.delete(p);
  else set.add(p);
  form.value.platforms = [...set];
}

async function runCollect() {
  const items = buildItems();
  if (!items.length) {
    error.value = mode.value === 'rows'
      ? t('search.errNoItemsRows')
      : t('search.errNoItemsBulk');
    return;
  }
  if (!form.value.platforms.length) {
    error.value = t('search.errNoPlatform');
    return;
  }
  const missing = form.value.platforms.filter(p => !keyStatus.value[p]?.set);
  if (missing.length) {
    error.value = t('search.errMissingKeys', { list: missing.join('、') });
    return;
  }
  await savePresetsNow();
  error.value = '';
  success.value = t('search.started');
  try {
    await launchCollect(items, form.value.platforms, form.value.topN, form.value.days);
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.startFailed');
    success.value = '';
  }
}

function applyCollectResult(r: CollectResult) {
  void loadPosts();
  const riskMsg = r.riskGraded ? t('search.riskMsg', { n: r.riskGraded }) : '';
  const filterMsg = r.filteredDead ? t('search.filterMsg', { n: r.filteredDead }) : '';
  if (r.quotaExceeded) {
    showQuotaModal({
      message: (r.quotaErrors || []).join('\n') || t('search.quotaDefault'),
      platforms: r.quotaPlatforms,
    });
  }
  if (r.collected > 0) {
    success.value = t('search.successCollected', {
      collected: r.collected,
      inserted: r.inserted,
      filterMsg,
      riskMsg,
    });
  } else if (r.quotaExceeded) {
    success.value = t('search.successQuotaEmpty');
    error.value = (r.quotaErrors || []).slice(0, 2).join('；') || t('search.quotaDefault');
  } else {
    success.value = t('search.successNoResults');
  }
}

async function exportCurrentBatch() {
  const batch = currentBatch.value;
  if (!batch && !collectedPosts.value.length) {
    error.value = t('search.errNoExport');
    return;
  }
  exportBusy.value = true;
  error.value = '';
  try {
    await exportPosts({
      batch: batch || undefined,
      platform: postFilter.value.platform || undefined,
      region: postFilter.value.region || undefined,
      format: 'csv',
    });
    success.value = batch ? t('search.exportedBatch', { batch }) : t('search.exportedCurrent');
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.exportFailed');
  } finally {
    exportBusy.value = false;
  }
}

async function deleteCurrentBatch() {
  const batch = currentBatch.value;
  if (!batch) {
    error.value = t('search.errNoBatch');
    return;
  }
  const ok = window.confirm(t('search.confirmDelete', { batch, n: collectedPosts.value.length }));
  if (!ok) return;
  deleteBusy.value = true;
  error.value = '';
  try {
    const { deleted } = await deletePostsBatch(batch);
    clearCollectDisplay();
    success.value = deleted > 0 ? t('search.deletedBatch', { n: deleted }) : t('search.batchCleared');
    void loadPosts();
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.deleteFailed');
  } finally {
    deleteBusy.value = false;
  }
}

watch(
  () => collectJobState.status,
  async st => {
    if (st === 'done' && collectJobState.result) {
      applyCollectResult(collectJobState.result);
    }
    if (st === 'failed') {
      error.value = collectJobState.error || t('search.collectFailed');
      success.value = '';
    }
  },
);

watch(
  () => collectJobState.result,
  r => {
    if (r && collectJobState.status === 'done') applyCollectResult(r);
  },
);

function fmtNum(n?: number) {
  if (n == null || n === 0) return t('common.dash');
  if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

function repostCount(p: UnifiedPost) {
  const m = p.metrics;
  return m.reposts ?? m.shares ?? 0;
}

function levelLabel(lv?: number) {
  if (!lv || lv >= 4) return 'L4';
  return `L${lv}`;
}

function levelClass(lv?: number) {
  if (lv === 1) return 'lv1';
  if (lv === 2) return 'lv2';
  if (lv === 3) return 'lv3';
  return 'lv4';
}

onMounted(async () => {
  await Promise.all([refreshDiagnostics(), loadKeyStatus(), loadPresets()]);
  if (collectJobState.status === 'done' && collectJobState.result) {
    applyCollectResult(collectJobState.result);
  }
});
</script>

<template>
  <div class="content-search">
    <div v-if="apiHealthState.connected === false" class="api-warn">
      {{ t('search.apiWarn') }}
      <button type="button" class="warn-link" @click="openApiModal">{{ t('search.troubleshoot') }}</button>
    </div>

    <div class="diag-bar">
      <span class="diag-title">{{ t('search.diagTitle') }}</span>
      <span class="diag-light" :class="{ ok: apiHealthState.connected, bad: apiHealthState.connected === false }"><i></i> {{ t('search.localApi') }}</span>
      <span class="diag-light" :class="{ ok: diag?.llm.configured, bad: diag && !diag.llm.configured }">
        <i></i> {{ t('search.llm') }}{{ diag?.llm.configured ? t('search.llmConfigured', { model: diag.llm.model }) : t('search.llmNotConfigured') }}
      </span>
      <span class="diag-light" :class="{ ok: keysReadyCount === keysTotal, bad: keysReadyCount === 0 }">
        <i></i> {{ t('search.platformKeys', { n: keysReadyCount, total: keysTotal }) }}
      </span>
      <button class="btn-ghost diag-refresh" @click="() => { refreshDiagnostics(); loadKeyStatus(); }">{{ t('search.recheck') }}</button>
    </div>

    <div class="card">
      <h3>{{ t('search.cardTitle') }}</h3>
      <p class="hint">{{ t('search.hint') }}</p>

      <div v-if="collecting" class="collect-progress">
        <span class="pulse"></span>
        {{ t('search.collecting', { msg: collectProgress.message || '' }) }}
        <span v-if="collectProgress.total">{{ t('search.collectingProgress', { done: collectProgress.done, total: collectProgress.total }) }}</span>
        {{ t('search.collectingHint') }}
      </div>

      <div class="platform-row">
        <span class="platform-label">{{ t('search.targetPlatforms') }}</span>
        <div class="platform-chips">
          <button
            v-for="p in PLATFORM_OPTIONS"
            :key="p"
            type="button"
            class="chip"
            :class="{ active: form.platforms.includes(p), nokey: !keyStatus[p]?.set }"
            @click="togglePlatform(p)"
          >{{ p }}</button>
        </div>
      </div>

      <div class="field-row compact">
        <div class="field">
          <label>{{ t('search.perPlatform') }}</label>
          <input v-model.number="form.topN" type="number" min="1" max="30" />
        </div>
        <div class="field">
          <label>{{ t('search.timeRangeDays') }}</label>
          <input v-model.number="form.days" type="number" min="1" max="365" />
        </div>
      </div>

      <div class="mode-tabs">
        <button type="button" class="mode-tab" :class="{ active: mode === 'rows' }" @click="mode = 'rows'">{{ t('search.modeRows') }}</button>
        <button type="button" class="mode-tab" :class="{ active: mode === 'bulk' }" @click="mode = 'bulk'">{{ t('search.modeBulk') }}</button>
      </div>

      <div v-if="mode === 'rows'" class="rows-wrap">
        <div class="rows-head">
          <span>{{ t('search.colEnabled') }}</span><span>{{ t('search.colRegion') }}</span><span>{{ t('search.colCategory') }}</span><span>{{ t('search.colKeyword') }}</span><span></span>
        </div>
        <div v-for="row in searchRows" :key="row.id" class="search-row" :class="{ disabled: !row.enabled }">
          <label class="en-check"><input v-model="row.enabled" type="checkbox" /></label>
          <select v-model="row.region" :disabled="!row.enabled">
            <option v-for="r in regionOpts" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
          <select v-model="row.categoryCode" :disabled="!row.enabled">
            <option v-for="c in categoryOpts" :key="c.code" :value="c.code">{{ c.label }}</option>
          </select>
          <input v-model="row.keyword" :disabled="!row.enabled" :placeholder="t('search.keywordPh')" />
          <button type="button" class="btn-icon" :title="t('search.removeRow')" @click="removeRow(row.id)">×</button>
        </div>
        <button type="button" class="btn-add-row" @click="addRow">{{ t('search.addRow') }}</button>
      </div>

      <div v-else class="field">
        <label>{{ t('search.bulkLabel') }}</label>
        <textarea
          v-model="bulkRaw"
          rows="8"
          :placeholder="t('search.bulkPh')"
        />
      </div>

      <button class="btn-trigger" :disabled="collecting" @click="runCollect">
        {{ collecting ? t('search.collectingBtn') : t('search.collectBtn', { n: buildItems().length || 0 }) }}
      </button>
      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">{{ success }}</p>
    </div>

    <div v-if="result" class="card">
      <h3>{{ t('search.summaryTitle', { batch: result.batch }) }}</h3>
      <div class="result-summary">
        {{ t('search.summaryLine', { collected: result.collected, inserted: result.inserted, updated: result.updated }) }}
        <span v-if="result.riskGraded">{{ t('search.riskGraded', { n: result.riskGraded }) }}</span>
      </div>
      <div class="result-platforms">
        <div v-for="p in form.platforms" :key="p" class="result-pf">
          <span class="rp-name">{{ p }}</span>
          <span class="rp-count">{{ t('search.postsCount', { n: result.platforms[p]?.posts ?? 0 }) }}</span>
          <span v-if="result.platforms[p]?.errors?.length" class="rp-err">⚠ {{ result.platforms[p].errors.join('；') }}</span>
        </div>
      </div>
    </div>

    <div v-if="collectedPosts.length" class="card posts-card">
      <div class="posts-head">
        <div class="posts-head-left">
          <h3>{{ t('search.batchPosts', { n: collectedPosts.length }) }}</h3>
          <span v-if="currentBatch" class="batch-tag">{{ t('search.batchTag', { batch: currentBatch }) }}</span>
        </div>
        <div class="posts-actions">
          <button class="btn-ghost" :disabled="exportBusy" @click="exportCurrentBatch">
            {{ exportBusy ? t('search.exporting') : t('search.exportCsv') }}
          </button>
          <button class="btn-danger" :disabled="deleteBusy || !currentBatch" @click="deleteCurrentBatch">
            {{ deleteBusy ? t('search.deleting') : t('search.deleteBatch') }}
          </button>
        </div>
        <div class="posts-filters">
          <select v-model="postFilter.platform">
            <option value="">{{ t('common.allPlatforms') }}</option>
            <option v-for="p in PLATFORM_OPTIONS" :key="p" :value="p">{{ p }}</option>
          </select>
          <select v-model="postFilter.region">
            <option value="">{{ t('common.allRegions') }}</option>
            <option v-for="r in regionOpts" :key="r.value" :value="r.value">{{ r.label }}</option>
          </select>
        </div>
      </div>
      <div class="table-scroll">
        <table class="posts-table">
          <thead>
            <tr>
              <th>{{ t('search.thPlatform') }}</th>
              <th>{{ t('search.thRegion') }}</th>
              <th>{{ t('search.thCategory') }}</th>
              <th>{{ t('search.thTitle') }}</th>
              <th>{{ t('search.thViews') }}</th>
              <th>{{ t('search.thLikes') }}</th>
              <th>{{ t('search.thReposts') }}</th>
              <th>{{ t('search.thComments') }}</th>
              <th>{{ t('search.thRisk') }}</th>
              <th>{{ t('search.thLink') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in filteredPosts" :key="p.id">
              <td><span class="pf-tag">{{ p.platform }}</span></td>
              <td>{{ regionLabel(p.region || '') || t('common.dash') }}</td>
              <td class="cat">{{ p.category || t('common.dash') }}</td>
              <td class="title-cell" :title="p.title">{{ p.title }}</td>
              <td class="num">{{ fmtNum(p.metrics.views) }}</td>
              <td class="num">{{ fmtNum(p.metrics.likes) }}</td>
              <td class="num">{{ fmtNum(repostCount(p)) }}</td>
              <td class="num">{{ fmtNum(p.metrics.comments) }}</td>
              <td><span class="level-tag" :class="levelClass(p.level)">{{ levelLabel(p.level) }}</span></td>
              <td><a :href="p.link" target="_blank" rel="noopener" class="link">{{ t('common.open') }}</a></td>
            </tr>
            <tr v-if="!filteredPosts.length">
              <td colspan="10" class="empty">{{ t('search.noMatch') }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.content-search { max-width: 1200px; }

.api-warn {
  margin-bottom: 12px; padding: 10px 14px; font-size: 13px; color: #b45309;
  background: #fffbeb; border: 1px solid #fcd34d; border-radius: 8px;
  .warn-link { margin-left: 8px; border: none; background: none; color: #b45309; font-weight: 600; cursor: pointer; text-decoration: underline; }
}

.diag-bar {
  display: flex; flex-wrap: wrap; align-items: center; gap: 14px;
  padding: 10px 14px; margin-bottom: 16px;
  background: var(--color-bg-page); border: 1px solid var(--color-border-light); border-radius: 8px; font-size: 12px;
}
.diag-title { color: var(--color-text-secondary); font-weight: 600; }
.diag-light {
  display: inline-flex; align-items: center; gap: 6px; color: var(--color-text-secondary);
  i { width: 8px; height: 8px; border-radius: 50%; background: var(--color-text-placeholder); }
  &.ok i { background: #16a34a; }
  &.bad i { background: #dc2626; }
}
.diag-refresh { margin-left: auto; padding: 4px 10px; font-size: 12px; }

.card {
  background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md);
  padding: 20px; box-shadow: var(--shadow-sm); margin-bottom: 16px;
  h3 { font-size: 15px; margin: 0 0 8px; }
}
.hint { font-size: 12px; color: var(--color-text-secondary); line-height: 1.6; margin: 0 0 14px; }

.key-row {
  display: flex; align-items: center; gap: 10px; margin-bottom: 10px;
  .key-name { width: 76px; font-size: 13px; font-weight: 600; flex: none; }
  input { flex: 1; padding: 8px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
  .key-test { font-size: 12px; flex: none; min-width: 64px;
    &.ok { color: #059669; } &.bad { color: #dc2626; }
  }
}

.platform-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; margin-bottom: 14px; }
.platform-label { font-size: 12px; color: var(--color-text-secondary); }
.platform-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.chip {
  padding: 6px 12px; border: 1px solid var(--color-border); border-radius: 6px;
  background: #fff; font-size: 12px; cursor: pointer;
  &.active { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
}

.mode-tabs { display: flex; gap: 8px; margin-bottom: 14px; }
.mode-tab {
  padding: 6px 14px; border: 1px solid var(--color-border); background: #fff;
  border-radius: 8px; font-size: 13px; cursor: pointer;
  &.active { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
}

.field-row.compact { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; max-width: 360px; margin-bottom: 12px; }
.field {
  margin-bottom: 12px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  input, textarea, select { width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
}

.rows-wrap { margin-bottom: 12px; }
.rows-head {
  display: grid; grid-template-columns: 44px 100px 160px 1fr 36px; gap: 8px;
  font-size: 11px; color: var(--color-text-secondary); margin-bottom: 6px; padding: 0 4px;
}
.search-row {
  display: grid; grid-template-columns: 44px 100px 160px 1fr 36px; gap: 8px; margin-bottom: 8px;
  select, input { padding: 8px 10px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
  &.disabled { opacity: 0.55; }
}
.en-check { display: flex; align-items: center; justify-content: center; }
.collect-progress {
  margin-bottom: 12px; padding: 10px 14px; font-size: 12px; color: #1d4ed8;
  background: #eff6ff; border: 1px solid #bfdbfe; border-radius: 8px;
  display: flex; align-items: center; gap: 8px; flex-wrap: wrap;
  .pulse {
    width: 8px; height: 8px; border-radius: 50%; background: #2563eb;
    animation: pulse 1.2s ease-in-out infinite;
  }
}
@keyframes pulse {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.35; }
}
.btn-icon {
  border: 1px solid var(--color-border); background: #fff; border-radius: 8px; cursor: pointer; font-size: 16px;
  &:disabled { opacity: 0.3; }
}
.btn-add-row {
  margin-top: 4px; padding: 6px 14px; border: 1px dashed var(--color-primary); background: #fff;
  color: var(--color-primary); border-radius: 8px; font-size: 13px; cursor: pointer;
}

.btn-primary, .btn-ghost, .btn-danger { padding: 8px 16px; border-radius: 8px; font-size: 13px; cursor: pointer; }
.btn-primary { border: none; background: var(--color-primary); color: #fff; &:disabled { opacity: 0.6; } }
.btn-ghost { border: 1px solid var(--color-border); background: #fff; &:disabled { opacity: 0.6; } }
.btn-danger { border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; &:disabled { opacity: 0.6; } }

.btn-trigger {
  margin-top: 4px; padding: 10px 22px; border: none; background: #2563eb; color: #fff;
  border-radius: 8px; font-size: 14px; font-weight: 600; cursor: pointer;
  &:disabled { opacity: 0.5; }
}

.error { color: #dc2626; font-size: 12px; margin: 10px 0 0; }
.success { color: #059669; font-size: 12px; margin: 10px 0 0; }

.result-summary { font-size: 13px; margin-bottom: 12px; }
.result-platforms { display: flex; flex-direction: column; gap: 8px; }
.result-pf {
  display: flex; align-items: center; gap: 12px; font-size: 13px;
  .rp-name { width: 76px; font-weight: 600; }
  .rp-err { color: #dc2626; font-size: 12px; }
}

.posts-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; margin-bottom: 12px;
  h3 { margin: 0; }
}
.posts-head-left { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; }
.batch-tag { font-size: 11px; color: var(--color-text-secondary); padding: 2px 8px; background: var(--color-bg-page); border-radius: 4px; }
.posts-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.posts-filters { display: flex; gap: 8px;
  select { padding: 6px 10px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 12px; }
}
.table-scroll { overflow: auto; max-height: 520px; border: 1px solid var(--color-border-light); border-radius: 8px; }
.posts-table {
  width: 100%; border-collapse: collapse; font-size: 12px;
  thead { position: sticky; top: 0; background: var(--color-bg-page); z-index: 1;
    th { padding: 8px 10px; text-align: left; font-weight: 500; color: var(--color-text-secondary); border-bottom: 1px solid var(--color-border); white-space: nowrap; }
  }
  tbody td { padding: 8px 10px; border-bottom: 1px solid var(--color-border-light); vertical-align: middle; }
}
.title-cell { max-width: 220px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.cat { max-width: 100px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }
.num { text-align: right; font-variant-numeric: tabular-nums; color: var(--color-text-secondary); }
.pf-tag { padding: 2px 6px; background: var(--color-bg-page); border-radius: 4px; font-size: 11px; }
.link { color: var(--color-primary); text-decoration: none; font-size: 11px; }
.empty { text-align: center; color: var(--color-text-placeholder); padding: 24px; }
.level-tag {
  font-size: 10px; padding: 2px 6px; border-radius: 4px; font-weight: 600;
  &.lv1 { background: #fef2f2; color: #dc2626; }
  &.lv2 { background: #fff7ed; color: #ea580c; }
  &.lv3 { background: #fefce8; color: #ca8a04; }
  &.lv4 { background: #f3f4f6; color: #6b7280; }
}

@media (max-width: 768px) {
  .rows-head, .search-row { grid-template-columns: 1fr; }
}
</style>
