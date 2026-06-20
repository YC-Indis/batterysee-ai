<script setup lang="ts">
import { onMounted, ref } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import { fetchSettings, updateSettings } from '../api/settings';

const loading = ref(true);
const saving = ref(false);
const error = ref('');
const success = ref('');

const form = ref({
  deepseek_api_key: '',
  deepseek_model: 'deepseek-chat',
  deepseek_base: 'https://api.deepseek.com',
  n8n_webhook_url: '',
});

const keyHint = ref('');
const keySet = ref(false);

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const s = await fetchSettings();
    form.value.deepseek_model = s.deepseek_model;
    form.value.deepseek_base = s.deepseek_base;
    form.value.n8n_webhook_url = s.n8n_webhook_url;
    keyHint.value = s.deepseek_api_key_hint;
    keySet.value = s.deepseek_api_key_set;
  } catch (e) {
    error.value = e instanceof Error ? e.message : '加载失败';
  } finally {
    loading.value = false;
  }
}

async function save() {
  saving.value = true;
  error.value = '';
  success.value = '';
  try {
    const payload: Record<string, string> = {
      deepseek_model: form.value.deepseek_model,
      deepseek_base: form.value.deepseek_base,
      n8n_webhook_url: form.value.n8n_webhook_url,
    };
    if (form.value.deepseek_api_key.trim()) {
      payload.deepseek_api_key = form.value.deepseek_api_key.trim();
    }
    const s = await updateSettings(payload);
    keyHint.value = s.deepseek_api_key_hint;
    keySet.value = s.deepseek_api_key_set;
    form.value.deepseek_api_key = '';
    success.value = '设置已保存';
  } catch (e) {
    error.value = e instanceof Error ? e.message : '保存失败';
  } finally {
    saving.value = false;
  }
}

onMounted(load);
</script>

<template>
  <div class="page">
    <PageHeader
      title="系统设置"
      subtitle="DeepSeek API、模型与 n8n Webhook（甲方可自行更换）"
    />

    <div v-if="loading" class="card">加载中…</div>
    <div v-else class="card">
      <h3>DeepSeek LLM</h3>
      <p class="hint">
        当前 Key：{{ keySet ? keyHint : '未配置' }}。留空 API Key 输入框则保持原 Key 不变。
      </p>

      <div class="field">
        <label>API Key</label>
        <input v-model="form.deepseek_api_key" type="password" placeholder="sk-..." autocomplete="off" />
      </div>
      <div class="field-row">
        <div class="field">
          <label>模型名称</label>
          <input v-model="form.deepseek_model" placeholder="deepseek-chat" />
        </div>
        <div class="field">
          <label>API 地址</label>
          <input v-model="form.deepseek_base" placeholder="https://api.deepseek.com" />
        </div>
      </div>

      <h3>n8n 工作流</h3>
      <p class="hint">
        填写 Webhook 后，「内容检索 → 开始采集」会向该地址 POST 任务列表。
        本地示例：<code>http://127.0.0.1:5678/webhook/battery-wf1</code>
      </p>
      <div class="field">
        <label>n8n Webhook URL</label>
        <input v-model="form.n8n_webhook_url" placeholder="http://127.0.0.1:5678/webhook/..." />
      </div>

      <p v-if="error" class="error">{{ error }}</p>
      <p v-if="success" class="success">{{ success }}</p>

      <button class="btn-primary" :disabled="saving" @click="save">
        {{ saving ? '保存中…' : '保存设置' }}
      </button>
    </div>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; max-width: 720px; }

.card {
  background: #fff;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 24px;
  box-shadow: var(--shadow-sm);

  h3 { font-size: 15px; margin: 0 0 8px; }
  h3 + .hint { margin-bottom: 12px; }
  h3:not(:first-child) { margin-top: 24px; }
}

.hint {
  font-size: 12px;
  color: var(--color-text-secondary);
  line-height: 1.6;
  code { background: var(--color-bg-page); padding: 1px 6px; border-radius: 4px; }
}

.field { margin-bottom: 14px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  input { width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
}

.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.btn-primary {
  margin-top: 8px;
  padding: 10px 20px;
  border: none;
  background: var(--color-primary);
  color: #fff;
  border-radius: 8px;
  cursor: pointer;
  &:disabled { opacity: 0.6; }
}

.error { color: #dc2626; font-size: 12px; }
.success { color: #059669; font-size: 12px; }

@media (max-width: 640px) {
  .field-row { grid-template-columns: 1fr; }
}
</style>
