<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import {
  createPost,
  deletePostsByIds,
  downloadImportTemplate,
  exportPosts,
  fetchPosts,
  importPostsCsv,
  updatePost,
  type PostFormPayload,
} from '../api/posts';
import { loadPosts } from '../store/dashboard';
import type { UnifiedPost } from '../types/post';
import { pageSubtitle, pageTitle, useI18n } from '../i18n';
import { regionLabel, regionOptions } from '../i18n/display';

import { COLLECT_PLATFORMS } from '../constants/platforms';

const { t } = useI18n();
const regionOpts = computed(() => regionOptions());

const PLATFORMS = COLLECT_PLATFORMS;

const loading = ref(false);
const error = ref('');
const success = ref('');
const posts = ref<UnifiedPost[]>([]);
const total = ref(0);
const page = ref(1);
const pageSize = 50;

const filters = ref({
  platform: '',
  region: '',
  batch: '',
  keyword: '',
});

const selected = ref<Set<string>>(new Set());
const selectAll = ref(false);

const showForm = ref(false);
const editing = ref<UnifiedPost | null>(null);
const formBusy = ref(false);
const importBusy = ref(false);
const exportBusy = ref(false);
const fileInput = ref<HTMLInputElement | null>(null);

const emptyForm = (): PostFormPayload => ({
  platform: 'YouTube',
  title: '',
  link: '',
  author: '',
  publishedAt: '',
  category: '',
  region: '北美',
  batch: '',
  level: 4,
  views: 0,
  likes: 0,
  comments: 0,
  shares: 0,
});

const form = ref<PostFormPayload>(emptyForm());

const totalPages = computed(() => Math.max(1, Math.ceil(total.value / pageSize)));

async function loadList() {
  loading.value = true;
  error.value = '';
  try {
    const data = await fetchPosts({
      limit: pageSize,
      offset: (page.value - 1) * pageSize,
      platform: filters.value.platform || undefined,
      region: filters.value.region || undefined,
      batch: filters.value.batch || undefined,
      keyword: filters.value.keyword || undefined,
    });
    posts.value = data.posts;
    total.value = data.total;
    selected.value = new Set();
    selectAll.value = false;
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('common.loadFailed');
  } finally {
    loading.value = false;
  }
}

function applyFilters() {
  page.value = 1;
  void loadList();
}

function toggleSelectAll() {
  if (selectAll.value) {
    selected.value = new Set(posts.value.map(p => p.id));
  } else {
    selected.value = new Set();
  }
}

function toggleRow(id: string) {
  const next = new Set(selected.value);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  selected.value = next;
  selectAll.value = posts.value.length > 0 && next.size === posts.value.length;
}

function openCreate() {
  editing.value = null;
  form.value = emptyForm();
  showForm.value = true;
}

function openEdit(p: UnifiedPost) {
  editing.value = p;
  form.value = {
    platform: p.platform,
    title: p.title,
    link: p.link,
    author: p.author,
    publishedAt: p.publishedAt || '',
    category: p.category,
    region: p.region || '北美',
    batch: p.batch,
    level: p.level ?? 4,
    views: p.metrics.views ?? 0,
    likes: p.metrics.likes ?? 0,
    comments: p.metrics.comments ?? 0,
    shares: p.metrics.shares ?? p.metrics.reposts ?? 0,
  };
  showForm.value = true;
}

function closeForm() {
  showForm.value = false;
  editing.value = null;
}

async function submitForm() {
  if (!form.value.title.trim() || !form.value.link.trim()) {
    error.value = t('library.formTitle') + ' / ' + t('library.formLink');
    return;
  }
  formBusy.value = true;
  error.value = '';
  try {
    if (editing.value) {
      await updatePost(editing.value.id, form.value);
      success.value = t('common.saved');
    } else {
      await createPost(form.value);
      success.value = t('common.saved');
    }
    closeForm();
    await loadList();
    await loadPosts();
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('common.saveFailed');
  } finally {
    formBusy.value = false;
  }
}

async function removeOne(p: UnifiedPost) {
  if (!window.confirm(`${t('common.delete')} · ${p.title.slice(0, 40)}`)) return;
  try {
    await deletePostsByIds([p.id]);
    success.value = t('search.deletedBatch', { n: 1 });
    await loadList();
    await loadPosts();
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.deleteFailed');
  }
}

async function removeSelected() {
  const ids = Array.from(selected.value);
  if (!ids.length) return;
  if (!window.confirm(t('search.confirmDelete', { batch: t('library.deleteSelected', { n: ids.length }), n: ids.length }))) return;
  try {
    const { deleted } = await deletePostsByIds(ids);
    success.value = t('search.deletedBatch', { n: deleted });
    await loadList();
    await loadPosts();
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.deleteFailed');
  }
}

async function doExport() {
  exportBusy.value = true;
  try {
    await exportPosts({
      platform: filters.value.platform || undefined,
      region: filters.value.region || undefined,
      batch: filters.value.batch || undefined,
      format: 'csv',
    });
    success.value = t('search.exportedCurrent');
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('search.exportFailed');
  } finally {
    exportBusy.value = false;
  }
}

async function doImport(ev: Event) {
  const input = ev.target as HTMLInputElement;
  const file = input.files?.[0];
  input.value = '';
  if (!file) return;
  importBusy.value = true;
  error.value = '';
  try {
    const r = await importPostsCsv(file);
    success.value = t('search.summaryLine', {
      collected: r.inserted + r.updated,
      inserted: r.inserted,
      updated: r.updated,
    });
    if (r.errors?.length) {
      error.value = r.errors.slice(0, 3).join('；');
    }
    await loadList();
    await loadPosts();
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('common.loadFailed');
  } finally {
    importBusy.value = false;
  }
}

function fmtNum(n?: number) {
  if (n == null || n === 0) return t('common.dash');
  if (n >= 10000) return (n / 1000).toFixed(1) + 'k';
  return String(n);
}

onMounted(() => { void loadList(); });
</script>

<template>
  <div class="page">
    <PageHeader
      :title="pageTitle('data-library')"
      :subtitle="pageSubtitle('data-library')"
    />

    <div class="toolbar card">
      <div class="toolbar-left">
        <button class="btn-primary" @click="openCreate">{{ t('library.addOne') }}</button>
        <button class="btn-ghost" @click="downloadImportTemplate">{{ t('library.downloadTemplate') }}</button>
        <button class="btn-ghost" :disabled="importBusy" @click="fileInput?.click()">
          {{ importBusy ? t('library.importing') : t('library.importCsv') }}
        </button>
        <input ref="fileInput" type="file" accept=".csv,text/csv" hidden @change="doImport" />
        <button class="btn-ghost" :disabled="exportBusy" @click="doExport">
          {{ exportBusy ? t('library.exporting') : t('library.exportCsv') }}
        </button>
        <button class="btn-danger" :disabled="!selected.size" @click="removeSelected">
          {{ t('library.deleteSelected', { n: selected.size }) }}
        </button>
      </div>
      <div class="toolbar-meta">{{ t('library.total', { n: total }) }}</div>
    </div>

    <div class="card filters">
      <select v-model="filters.platform" @change="applyFilters">
        <option value="">{{ t('common.allPlatforms') }}</option>
        <option v-for="p in PLATFORMS" :key="p" :value="p">{{ p }}</option>
      </select>
      <select v-model="filters.region" @change="applyFilters">
        <option value="">{{ t('common.allRegions') }}</option>
        <option v-for="r in regionOpts" :key="r.value" :value="r.value">{{ r.label }}</option>
      </select>
      <input v-model="filters.batch" type="text" :placeholder="t('library.batchPh')" @keydown.enter="applyFilters" />
      <input
        v-model="filters.keyword"
        type="search"
        :placeholder="t('library.keywordPh')"
        @keydown.enter="applyFilters"
      />
      <button class="btn-ghost" @click="applyFilters">{{ t('common.filter') }}</button>
    </div>

    <p v-if="error" class="msg error">{{ error }}</p>
    <p v-if="success" class="msg success">{{ success }}</p>

    <div class="card table-card">
      <div v-if="loading" class="loading">{{ t('common.loading') }}</div>
      <div v-else class="table-scroll">
        <table class="data-table">
          <thead>
            <tr>
              <th class="chk"><input type="checkbox" :checked="selectAll" @change="selectAll = ($event.target as HTMLInputElement).checked; toggleSelectAll()" /></th>
              <th>{{ t('search.thPlatform') }}</th>
              <th>{{ t('search.thRegion') }}</th>
              <th>{{ t('search.thCategory') }}</th>
              <th>{{ t('search.thTitle') }}</th>
              <th>{{ t('search.thViews') }}</th>
              <th>{{ t('search.thLikes') }}</th>
              <th>{{ t('library.thBatch') }}</th>
              <th>{{ t('library.thActions') }}</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="p in posts" :key="p.id">
              <td class="chk"><input type="checkbox" :checked="selected.has(p.id)" @change="toggleRow(p.id)" /></td>
              <td><span class="tag">{{ p.platform }}</span></td>
              <td>{{ p.region ? regionLabel(p.region) : t('common.dash') }}</td>
              <td class="cat">{{ p.category || t('common.dash') }}</td>
              <td class="title" :title="p.title">{{ p.title }}</td>
              <td class="num">{{ fmtNum(p.metrics.views) }}</td>
              <td class="num">{{ fmtNum(p.metrics.likes) }}</td>
              <td class="batch">{{ p.batch || t('common.dash') }}</td>
              <td class="actions">
                <a :href="p.link" target="_blank" rel="noopener" class="link">{{ t('common.open') }}</a>
                <button class="link-btn" @click="openEdit(p)">{{ t('common.edit') }}</button>
                <button class="link-del" @click="removeOne(p)">{{ t('common.delete') }}</button>
              </td>
            </tr>
            <tr v-if="!posts.length">
              <td colspan="9" class="empty">{{ t('library.empty') }}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-if="totalPages > 1" class="pager">
        <button class="btn-ghost" :disabled="page <= 1" @click="page--; loadList()">{{ t('library.prev') }}</button>
        <span>{{ page }} / {{ totalPages }}</span>
        <button class="btn-ghost" :disabled="page >= totalPages" @click="page++; loadList()">{{ t('library.next') }}</button>
      </div>
    </div>

    <div v-if="showForm" class="modal-mask" @click.self="closeForm">
      <div class="modal">
        <h3>{{ editing ? t('library.editPost') : t('library.addPost') }}</h3>
        <div class="form-grid">
          <label>{{ t('library.formPlatform') }}<select v-model="form.platform"><option v-for="p in PLATFORMS" :key="p" :value="p">{{ p }}</option></select></label>
          <label>{{ t('library.formRegion') }}<select v-model="form.region"><option v-for="r in regionOpts" :key="r.value" :value="r.value">{{ r.label }}</option></select></label>
          <label class="full">{{ t('library.formCategory') }}<input v-model="form.category" :placeholder="t('library.formCategoryPh')" /></label>
          <label class="full">{{ t('library.formTitle') }}<input v-model="form.title" /></label>
          <label class="full">{{ t('library.formLink') }}<input v-model="form.link" placeholder="https://..." /></label>
          <label>{{ t('library.formAuthor') }}<input v-model="form.author" /></label>
          <label>{{ t('library.formDate') }}<input v-model="form.publishedAt" placeholder="2025-01-15" /></label>
          <label>{{ t('library.formViews') }}<input v-model.number="form.views" type="number" min="0" /></label>
          <label>{{ t('library.formLikes') }}<input v-model.number="form.likes" type="number" min="0" /></label>
          <label>{{ t('library.formComments') }}<input v-model.number="form.comments" type="number" min="0" /></label>
          <label>{{ t('library.formShares') }}<input v-model.number="form.shares" type="number" min="0" /></label>
          <label>{{ t('library.formRisk') }}<select v-model.number="form.level"><option :value="1">L1</option><option :value="2">L2</option><option :value="3">L3</option><option :value="4">L4</option></select></label>
          <label>{{ t('library.formBatch') }}<input v-model="form.batch" :placeholder="t('library.formBatchPh')" /></label>
        </div>
        <div class="modal-actions">
          <button class="btn-ghost" @click="closeForm">{{ t('common.cancel') }}</button>
          <button class="btn-primary" :disabled="formBusy" @click="submitForm">{{ formBusy ? t('common.saving') : t('common.save') }}</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; max-width: 1200px; }

.card {
  background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md);
  padding: 16px 20px; box-shadow: var(--shadow-sm); margin-bottom: 12px;
}

.toolbar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.toolbar-left { display: flex; flex-wrap: wrap; gap: 8px; }
.toolbar-meta { font-size: 13px; color: var(--color-text-secondary); }

.filters {
  display: flex; flex-wrap: wrap; gap: 8px; align-items: center;
  select, input { padding: 7px 10px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 12px; }
  input[type="search"] { min-width: 160px; flex: 1; }
}

.btn-primary, .btn-ghost, .btn-danger {
  padding: 8px 14px; border-radius: 8px; font-size: 13px; cursor: pointer;
  &:disabled { opacity: 0.6; }
}
.btn-primary { border: none; background: var(--color-primary); color: #fff; }
.btn-ghost { border: 1px solid var(--color-border); background: #fff; }
.btn-danger { border: 1px solid #fecaca; background: #fef2f2; color: #dc2626; }

.msg { font-size: 12px; margin: 0 0 8px; &.error { color: #dc2626; } &.success { color: #059669; } }

.table-scroll { overflow: auto; max-height: 560px; }
.data-table {
  width: 100%; border-collapse: collapse; font-size: 12px;
  th, td { padding: 8px 10px; border-bottom: 1px solid var(--color-border-light); text-align: left; vertical-align: middle; }
  thead { position: sticky; top: 0; background: var(--color-bg-page); z-index: 1; }
  .chk { width: 36px; }
  .title { max-width: 260px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  .cat, .batch { max-width: 100px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; font-size: 11px; }
  .num { text-align: right; font-variant-numeric: tabular-nums; }
  .tag { padding: 2px 6px; background: var(--color-bg-page); border-radius: 4px; }
  .actions { white-space: nowrap; display: flex; gap: 8px; align-items: center; }
  .link { color: var(--color-primary); font-size: 11px; text-decoration: none; }
  .link-btn, .link-del { border: none; background: none; cursor: pointer; font-size: 11px; padding: 0; }
  .link-btn { color: var(--color-primary); }
  .link-del { color: #dc2626; }
  .empty { text-align: center; color: var(--color-text-placeholder); padding: 32px; }
}

.pager { display: flex; align-items: center; justify-content: center; gap: 12px; margin-top: 12px; font-size: 13px; }
.loading { padding: 24px; text-align: center; color: var(--color-text-secondary); }

.modal-mask {
  position: fixed; inset: 0; background: rgba(0,0,0,.35); z-index: 100;
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.modal {
  background: #fff; border-radius: 12px; padding: 20px 24px; width: min(640px, 100%);
  max-height: 90vh; overflow: auto;
  h3 { margin: 0 0 16px; font-size: 16px; }
}
.form-grid {
  display: grid; grid-template-columns: 1fr 1fr; gap: 12px;
  label { display: flex; flex-direction: column; gap: 4px; font-size: 12px; color: var(--color-text-secondary);
    input, select { padding: 8px 10px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 13px; color: var(--color-text-primary); }
    &.full { grid-column: 1 / -1; }
  }
}
.modal-actions { display: flex; justify-content: flex-end; gap: 8px; margin-top: 16px; }

@media (max-width: 640px) {
  .form-grid { grid-template-columns: 1fr; label.full { grid-column: auto; } }
}
</style>
