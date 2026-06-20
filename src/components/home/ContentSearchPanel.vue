<script setup lang="ts">
import { computed, onMounted, ref } from 'vue';
import {
  createSearchJob,
  createSearchJobsBatch,
  deleteSearchJob,
  fetchSearchJobs,
  parseSearchInput,
  triggerSearchJobs,
  type ParsedSearchItem,
  type SearchJob,
} from '../../api/searchJobs';
import { SEARCH_CATEGORIES, categoryLabel, type SearchCategoryCode } from '../../constants/searchCategories';

const PLATFORM_OPTIONS = ['YouTube', 'X', 'TikTok', 'LinkedIn'] as const;

const jobs = ref<SearchJob[]>([]);
const loading = ref(false);
const saving = ref(false);
const parsing = ref(false);
const triggering = ref(false);
const error = ref('');
const success = ref('');
const apiOk = ref<boolean | null>(null);

const mode = ref<'single' | 'bulk'>('single');
const parsedPreview = ref<ParsedSearchItem[]>([]);

const form = ref({
  categoryCode: 'A' as SearchCategoryCode,
  bulkCategoryCode: 'A' as SearchCategoryCode,
  query: '',
  bulkRaw: '',
  platforms: ['YouTube', 'X', 'TikTok', 'LinkedIn'] as string[],
});

const statusLabel: Record<string, string> = {
  pending: '待采集',
  running: '采集中',
  done: '已完成',
  failed: '失败',
};

const pendingCount = computed(() => jobs.value.filter(j => j.status === 'pending').length);

const tableColumns = computed(() => {
  const cols: Array<{ key: string; label: string }> = [
    { key: 'id', label: 'ID' },
    { key: 'label', label: '标签' },
    { key: 'query', label: '检索词' },
    { key: 'platforms', label: '平台' },
    { key: 'status', label: '状态' },
  ];
  if (jobs.value.some(j => j.note)) cols.push({ key: 'note', label: '备注' });
  cols.push({ key: 'actions', label: '操作' });
  return cols;
});

function cellValue(job: SearchJob, key: string): string {
  if (key === 'platforms') return job.platforms.join(' / ');
  if (key === 'status') return statusLabel[job.status] || job.status;
  if (key === 'label') return categoryLabel(job.label || job.category);
  return String((job as Record<string, unknown>)[key] ?? '—');
}

async function checkApi() {
  try {
    const res = await fetch('/health');
    apiOk.value = res.ok;
  } catch {
    apiOk.value = false;
  }
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    jobs.value = await fetchSearchJobs();
    apiOk.value = true;
  } catch (e) {
    apiOk.value = false;
    error.value = e instanceof Error ? e.message : '加载失败';
  } finally {
    loading.value = false;
  }
}

function togglePlatform(p: string) {
  const set = new Set(form.value.platforms);
  if (set.has(p)) set.delete(p);
  else set.add(p);
  form.value.platforms = [...set];
}

function selectedLabel(code: SearchCategoryCode) {
  return SEARCH_CATEGORIES.find(c => c.code === code)?.label ?? code;
}

async function submitSingle() {
  if (!form.value.query.trim()) {
    error.value = '请填写检索词';
    return;
  }
  if (!form.value.platforms.length) {
    error.value = '请至少选择一个平台';
    return;
  }
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    await createSearchJob({
      label: selectedLabel(form.value.categoryCode),
      query: form.value.query.trim(),
      platforms: form.value.platforms,
    });
    form.value.query = '';
    success.value = '已加入队列，可点击「开始采集」触发 n8n 工作流';
    await load();
  } catch (e) {
    error.value = e instanceof Error ? e.message : '保存失败';
  } finally {
    saving.value = false;
  }
}

async function runParse() {
  if (!form.value.bulkRaw.trim()) {
    error.value = '请先粘贴检索词（每行一条）';
    return;
  }
  parsing.value = true;
  error.value = '';
  try {
    parsedPreview.value = await parseSearchInput(
      form.value.bulkRaw.trim(),
      selectedLabel(form.value.bulkCategoryCode),
    );
  } catch (e) {
    error.value = e instanceof Error ? e.message : 'AI 拆分失败';
    parsedPreview.value = [];
  } finally {
    parsing.value = false;
  }
}

async function submitBulk() {
  if (!parsedPreview.value.length) {
    error.value = '请先点击「AI 智能拆分」';
    return;
  }
  if (!form.value.platforms.length) {
    error.value = '请至少选择一个平台';
    return;
  }
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    await createSearchJobsBatch(parsedPreview.value, form.value.platforms);
    form.value.bulkRaw = '';
    parsedPreview.value = [];
    success.value = '批量任务已加入队列';
    await load();
  } catch (e) {
    error.value = e instanceof Error ? e.message : '批量提交失败';
  } finally {
    saving.value = false;
  }
}

async function runTrigger() {
  triggering.value = true;
  error.value = '';
  success.value = '';
  try {
    const res = await triggerSearchJobs();
    success.value = `已触发 ${res.count} 条任务。${res.message}`;
    await load();
  } catch (e) {
    error.value = e instanceof Error ? e.message : '触发失败';
  } finally {
    triggering.value = false;
  }
}

async function remove(id: number) {
  try {
    await deleteSearchJob(id);
    jobs.value = jobs.value.filter(j => j.id !== id);
  } catch (e) {
    error.value = e instanceof Error ? e.message : '删除失败';
  }
}

onMounted(async () => {
  await checkApi();
  await load();
});
</script>

<template>
  <div class="content-search">
    <div v-if="apiOk === false" class="api-warn">
      本地 API 未连接。请运行 <code>server/run-local.ps1</code> 或双击桌面 BatterySee Dev。
    </div>

    <div class="workflow-bar">
      <div class="workflow-bar__info">
        <strong>工作流交互</strong>
        <span>① 提交检索词 → ② 点击「开始采集」→ n8n 读取任务并采集 → ③ 趋势雷达刷新</span>
      </div>
      <button
        class="btn-trigger"
        :disabled="triggering || pendingCount === 0"
        @click="runTrigger"
      >
        {{ triggering ? '触发中…' : `开始采集（${pendingCount} 条待执行）` }}
      </button>
    </div>

    <div class="mode-tabs">
      <button type="button" class="mode-tab" :class="{ active: mode === 'single' }" @click="mode = 'single'">单条添加</button>
      <button type="button" class="mode-tab" :class="{ active: mode === 'bulk' }" @click="mode = 'bulk'">批量粘贴</button>
    </div>

    <div class="platform-row">
      <span class="platform-label">目标平台</span>
      <div class="platform-chips">
        <button
          v-for="p in PLATFORM_OPTIONS"
          :key="p"
          type="button"
          class="chip"
          :class="{ active: form.platforms.includes(p) }"
          @click="togglePlatform(p)"
        >{{ p }}</button>
      </div>
      <span class="platform-hint">点击可选中/取消，至少保留一个平台</span>
    </div>

    <div v-if="mode === 'single'" class="form-block">
      <div class="field-row">
        <div class="field">
          <label>标签（A–F）</label>
          <select v-model="form.categoryCode">
            <option v-for="c in SEARCH_CATEGORIES" :key="c.code" :value="c.code">{{ c.label }}</option>
          </select>
        </div>
        <div class="field field--wide">
          <label>检索词</label>
          <input v-model="form.query" placeholder="例如：solid state battery OR 固态电池 量产" />
        </div>
      </div>
      <button class="btn-primary" :disabled="saving" @click="submitSingle">
        {{ saving ? '提交中…' : '提交到队列' }}
      </button>
    </div>

    <div v-else class="form-block">
      <div class="field-row">
        <div class="field">
          <label>默认标签（无行首标记时使用）</label>
          <select v-model="form.bulkCategoryCode">
            <option v-for="c in SEARCH_CATEGORIES" :key="c.code" :value="c.code">{{ c.label }}</option>
          </select>
        </div>
      </div>
      <div class="field">
        <label>批量检索词（每行一条；可用「A 检索词」或「A|检索词」指定标签）</label>
        <textarea
          v-model="form.bulkRaw"
          rows="8"
          placeholder="solid state battery news&#10;B|electric bus battery&#10;C BESS project OR 储能招标"
        />
      </div>
      <div class="actions">
        <button class="btn-ghost" :disabled="parsing" @click="runParse">
          {{ parsing ? 'DeepSeek 拆分中…' : 'AI 智能拆分' }}
        </button>
        <button class="btn-primary" :disabled="saving || !parsedPreview.length" @click="submitBulk">
          {{ saving ? '提交中…' : `确认提交 ${parsedPreview.length || 0} 条` }}
        </button>
      </div>
      <div v-if="parsedPreview.length" class="preview-table-wrap">
        <table class="jobs-table">
          <thead><tr><th>标签</th><th>检索词</th></tr></thead>
          <tbody>
            <tr v-for="(item, i) in parsedPreview" :key="i">
              <td>{{ item.label }}</td>
              <td>{{ item.query }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <p v-if="error" class="error">{{ error }}</p>
    <p v-if="success" class="success">{{ success }}</p>

    <div class="list-block">
      <div class="list-head">
        <h3>检索队列</h3>
        <button class="btn-ghost" :disabled="loading" @click="load">刷新</button>
      </div>
      <div v-if="loading" class="list-empty">加载中…</div>
      <div v-else-if="!jobs.length" class="list-empty">暂无任务</div>
      <div v-else class="table-scroll">
        <table class="jobs-table">
          <thead>
            <tr><th v-for="col in tableColumns" :key="col.key">{{ col.label }}</th></tr>
          </thead>
          <tbody>
            <tr v-for="job in jobs" :key="job.id">
              <td v-for="col in tableColumns" :key="col.key">
                <button v-if="col.key === 'actions'" class="link-btn" @click="remove(job.id)">删除</button>
                <span v-else-if="col.key === 'status'" class="status" :data-status="job.status">{{ cellValue(job, col.key) }}</span>
                <span v-else>{{ cellValue(job, col.key) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.content-search { max-width: 1100px; }

.api-warn {
  margin-bottom: 12px;
  padding: 10px 14px;
  font-size: 13px;
  color: #b45309;
  background: #fffbeb;
  border: 1px solid #fcd34d;
  border-radius: 8px;
  code { font-size: 12px; }
}

.workflow-bar {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 16px;
  margin-bottom: 16px;
  background: linear-gradient(135deg, rgba(74, 144, 217, 0.08), rgba(37, 99, 235, 0.06));
  border: 1px solid rgba(74, 144, 217, 0.25);
  border-radius: 10px;

  &__info {
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 12px;
    color: var(--color-text-secondary);
    strong { font-size: 14px; color: var(--color-text-primary); }
  }
}

.btn-trigger {
  padding: 10px 20px;
  border: none;
  background: #2563eb;
  color: #fff;
  border-radius: 8px;
  font-size: 14px;
  font-weight: 600;
  cursor: pointer;
  white-space: nowrap;
  &:disabled { opacity: 0.5; cursor: not-allowed; }
}

.mode-tabs { display: flex; gap: 8px; margin-bottom: 16px; }

.mode-tab {
  padding: 8px 16px;
  border: 1px solid var(--color-border);
  background: #fff;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
  &.active { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
}

.platform-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
  padding: 12px;
  background: var(--color-bg-page);
  border-radius: 8px;
}

.platform-label { font-size: 12px; color: var(--color-text-secondary); }
.platform-hint { font-size: 11px; color: var(--color-text-placeholder); }

.platform-chips { display: flex; flex-wrap: wrap; gap: 8px; }

.chip {
  padding: 6px 12px;
  border: 1px solid var(--color-border);
  border-radius: 6px;
  background: #fff;
  font-size: 12px;
  cursor: pointer;
  &.active { background: var(--color-primary); border-color: var(--color-primary); color: #fff; }
}

.field-row {
  display: grid;
  grid-template-columns: 240px 1fr;
  gap: 12px;
  margin-bottom: 12px;
}

.field {
  margin-bottom: 12px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  input, textarea, select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid var(--color-border);
    border-radius: 8px;
    font-size: 13px;
  }
}

.actions { display: flex; gap: 10px; margin-top: 8px; }

.btn-primary, .btn-ghost {
  padding: 8px 16px;
  border-radius: 8px;
  font-size: 13px;
  cursor: pointer;
}

.btn-primary {
  border: none;
  background: var(--color-primary);
  color: #fff;
  &:disabled { opacity: 0.6; }
}

.btn-ghost {
  border: 1px solid var(--color-border);
  background: #fff;
}

.error { color: #dc2626; font-size: 12px; margin: 8px 0; }
.success { color: #059669; font-size: 12px; margin: 8px 0; }

.list-block { margin-top: 24px; border-top: 1px solid var(--color-border-light); padding-top: 16px; }

.list-head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  h3 { font-size: 14px; margin: 0; }
}

.list-empty {
  padding: 24px;
  text-align: center;
  font-size: 13px;
  color: var(--color-text-placeholder);
  border: 1px dashed var(--color-border);
  border-radius: 8px;
}

.table-scroll { overflow-x: auto; }
.preview-table-wrap { margin-top: 12px; max-height: 220px; overflow: auto; }

.jobs-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
  th, td {
    padding: 10px 8px;
    border-bottom: 1px solid var(--color-border-light);
    text-align: left;
    vertical-align: top;
  }
  th { color: var(--color-text-secondary); white-space: nowrap; }
}

.status[data-status='pending'] { color: #b45309; }
.status[data-status='running'] { color: var(--color-primary); }
.status[data-status='done'] { color: var(--color-success); }
.status[data-status='failed'] { color: #dc2626; }

.link-btn { border: none; background: none; color: var(--color-primary); cursor: pointer; font-size: 12px; }

@media (max-width: 768px) {
  .field-row { grid-template-columns: 1fr; }
}
</style>
