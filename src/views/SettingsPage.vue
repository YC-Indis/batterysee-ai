<script setup lang="ts">
import { onMounted, ref, watch } from 'vue';
import PageHeader from '../components/cockpit/PageHeader.vue';
import {
  fetchSettings,
  LLM_PROVIDER_PRESETS,
  testLlmProfile,
  testPlatformKey,
  updateSettings,
  type LlmProfileDraft,
  type SettingsUpdatePayload,
} from '../api/settings';
import { addMemory, deleteMemory, fetchMemories, updateMemory, type Memory } from '../api/memory';
import { openApiModal } from '../store/apiHealth';
import { pageSubtitle, pageTitle, useI18n } from '../i18n';

import { COLLECT_PLATFORMS, type CollectPlatform } from '../constants/platforms';

const { t } = useI18n();

const PLATFORM_OPTIONS = COLLECT_PLATFORMS;
type PlatformName = CollectPlatform;

const KEY_FIELD: Record<PlatformName, keyof SettingsUpdatePayload> = {
  YouTube: 'rapidapi_key_youtube',
  X: 'rapidapi_key_x',
  TikTok: 'rapidapi_key_tiktok',
  LinkedIn: 'rapidapi_key_linkedin',
};

const loading = ref(true);
const error = ref('');
const saveStatus = ref<'idle' | 'saving' | 'saved' | 'error'>('idle');
const skipAutoSave = ref(true);

const activeLlmId = ref('default');
const llmProfiles = ref<LlmProfileDraft[]>([]);
const llmTest = ref<Record<string, { ok: boolean; message: string; testing: boolean }>>({});

const keyInputs = ref<Record<PlatformName, string>>({
  YouTube: '', X: '', TikTok: '', LinkedIn: '',
});
const keyStatus = ref<Record<string, { set: boolean }>>({});
const keyTest = ref<Record<string, { ok: boolean; message: string; testing: boolean }>>({});

const memories = ref<Memory[]>([]);
const newSkill = ref('');
const skillDrafts = ref<Record<number, string>>({});

let settingsTimer: ReturnType<typeof setTimeout> | null = null;
let keysTimer: ReturnType<typeof setTimeout> | null = null;
let skillTimer: ReturnType<typeof setTimeout> | null = null;
const skillEditTimers: Record<number, ReturnType<typeof setTimeout>> = {};
const SAVE_DELAY_MS = 2500;
let lastSavedFingerprint = '';

function settingsFingerprint() {
  return JSON.stringify({
    active: activeLlmId.value,
    profiles: llmProfiles.value.map(p => ({
      id: p.id,
      name: p.name,
      model: p.model,
      base_url: p.base_url,
      api_key: p.api_key,
    })),
  });
}

function newProfileId() {
  return `llm-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function profileToDraft(p: { id: string; name: string; model: string; base_url: string; api_key_set: boolean }): LlmProfileDraft {
  return {
    id: p.id,
    name: p.name,
    model: p.model,
    base_url: p.base_url,
    api_key: '',
    api_key_set: p.api_key_set,
  };
}

function buildLlmPayload() {
  return llmProfiles.value.map(p => ({
    id: p.id,
    name: p.name,
    model: p.model,
    base_url: p.base_url,
    ...(p.api_key.trim() ? { api_key: p.api_key.trim() } : {}),
  }));
}

async function persistSettings(extra: SettingsUpdatePayload = {}) {
  const fp = settingsFingerprint();
  if (fp === lastSavedFingerprint && !extra.rapidapi_key_youtube) return;

  saveStatus.value = 'saving';
  error.value = '';
  try {
    const s = await updateSettings({
      llm_active_id: activeLlmId.value,
      llm_profiles: buildLlmPayload(),
      ...extra,
    });
    keyStatus.value = s.platform_keys || {};
    skipAutoSave.value = true;
    activeLlmId.value = s.llm_active_id;
    for (const p of llmProfiles.value) {
      const remote = s.llm_profiles.find(r => r.id === p.id);
      if (remote) {
        p.api_key_set = remote.api_key_set;
        if (p.api_key.trim()) p.api_key = '';
      }
    }
    skipAutoSave.value = false;
    lastSavedFingerprint = settingsFingerprint();
    saveStatus.value = 'saved';
  } catch (e) {
    saveStatus.value = 'error';
    error.value = e instanceof Error ? e.message : t('settings.autoSaveFailed');
    if (error.value.includes('加载') || error.value.includes('fetch')) {
      openApiModal();
    }
  }
}

function scheduleLlmSave() {
  if (skipAutoSave.value) return;
  if (settingsTimer) clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => { void persistSettings(); }, SAVE_DELAY_MS);
}

function scheduleKeySave(platform: PlatformName) {
  if (skipAutoSave.value) return;
  const v = keyInputs.value[platform].trim();
  if (!v) return;
  if (keysTimer) clearTimeout(keysTimer);
  keysTimer = setTimeout(async () => {
    const fpBefore = settingsFingerprint();
    saveStatus.value = 'saving';
    try {
      const payload: SettingsUpdatePayload = { [KEY_FIELD[platform]]: v };
      const s = await updateSettings(payload);
      keyStatus.value = s.platform_keys || {};
      keyInputs.value[platform] = '';
      lastSavedFingerprint = fpBefore;
      saveStatus.value = 'saved';
    } catch (e) {
      saveStatus.value = 'error';
      error.value = e instanceof Error ? e.message : t('settings.keySaveFailed');
      openApiModal();
    }
  }, SAVE_DELAY_MS);
}

async function load() {
  loading.value = true;
  error.value = '';
  try {
    const s = await fetchSettings();
    activeLlmId.value = s.llm_active_id || s.llm_profiles[0]?.id || 'default';
    llmProfiles.value = s.llm_profiles?.length
      ? s.llm_profiles.map(profileToDraft)
      : [{
          id: 'default',
          name: t('settings.defaultModel'),
          model: s.deepseek_model,
          base_url: s.deepseek_base,
          api_key: '',
          api_key_set: s.deepseek_api_key_set,
        }];
    keyStatus.value = s.platform_keys || {};
  } catch (e) {
    error.value = e instanceof Error ? e.message : t('common.loadFailed');
    openApiModal();
  } finally {
    loading.value = false;
    skipAutoSave.value = false;
    lastSavedFingerprint = settingsFingerprint();
  }
}

async function loadMemories() {
  try {
    const list = await fetchMemories();
    memories.value = list;
    const drafts: Record<number, string> = {};
    for (const m of list) drafts[m.id] = m.content;
    skillDrafts.value = drafts;
  } catch {
    memories.value = [];
  }
}

function addLlmProfile() {
  llmProfiles.value.push({
    id: newProfileId(),
    name: t('settings.newModel'),
    model: '',
    base_url: '',
    api_key: '',
    api_key_set: false,
  });
  scheduleLlmSave();
}

function removeLlmProfile(id: string) {
  if (llmProfiles.value.length <= 1) return;
  llmProfiles.value = llmProfiles.value.filter(p => p.id !== id);
  if (activeLlmId.value === id) {
    activeLlmId.value = llmProfiles.value[0].id;
  }
  scheduleLlmSave();
}

function applyPreset(p: LlmProfileDraft, preset: typeof LLM_PROVIDER_PRESETS[number]) {
  p.name = preset.label;
  p.model = preset.model;
  p.base_url = preset.base_url;
  scheduleLlmSave();
}

function onPresetPick(profile: LlmProfileDraft, e: Event) {
  const sel = e.target as HTMLSelectElement;
  const pr = LLM_PROVIDER_PRESETS.find(x => x.label === sel.value);
  sel.value = '';
  if (pr) applyPreset(profile, pr);
}

async function testLlm(id: string) {
  llmTest.value[id] = { ok: false, message: t('settings.testing'), testing: true };
  try {
    await persistSettings();
    const r = await testLlmProfile(id);
    llmTest.value[id] = { ok: r.ok, message: r.message, testing: false };
  } catch (e) {
    llmTest.value[id] = {
      ok: false,
      message: e instanceof Error ? e.message : '测试失败',
      testing: false,
    };
  }
}

async function testKey(platform: PlatformName) {
  keyTest.value[platform] = { ok: false, message: '校验中…', testing: true };
  try {
    const r = await testPlatformKey(platform, keyInputs.value[platform].trim());
    keyTest.value[platform] = { ok: r.ok, message: r.message, testing: false };
  } catch (e) {
    keyTest.value[platform] = {
      ok: false,
      message: e instanceof Error ? e.message : '校验失败',
      testing: false,
    };
  }
}

function scheduleSkillAdd() {
  if (skillTimer) clearTimeout(skillTimer);
  skillTimer = setTimeout(async () => {
    const text = newSkill.value.trim();
    if (text.length < 4) return;
    try {
      const m = await addMemory(text, 'skill');
      memories.value.unshift(m);
      skillDrafts.value[m.id] = m.content;
      newSkill.value = '';
      saveStatus.value = 'saved';
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Skill 保存失败';
    }
  }, 1500);
}

function markDirty() {
  if (skipAutoSave.value) return;
  scheduleLlmSave();
}

function scheduleSkillEdit(id: number) {
  if (skillEditTimers[id]) clearTimeout(skillEditTimers[id]);
  skillEditTimers[id] = setTimeout(async () => {
    const text = (skillDrafts.value[id] || '').trim();
    if (!text) return;
    try {
      await updateMemory(id, text);
      const m = memories.value.find(x => x.id === id);
      if (m) m.content = text;
      saveStatus.value = 'saved';
    } catch (e) {
      error.value = e instanceof Error ? e.message : 'Skill 更新失败';
    }
  }, 800);
}

async function removeSkill(id: number) {
  try {
    await deleteMemory(id);
    memories.value = memories.value.filter(m => m.id !== id);
    delete skillDrafts.value[id];
  } catch (e) {
    error.value = e instanceof Error ? e.message : '删除失败';
  }
}

watch(activeLlmId, () => { markDirty(); });

watch(
  llmProfiles,
  () => { markDirty(); },
  { deep: true },
);

watch(keyInputs, () => {
  for (const p of PLATFORM_OPTIONS) {
    if (keyInputs.value[p].trim()) scheduleKeySave(p);
  }
}, { deep: true });

watch(newSkill, scheduleSkillAdd);

onMounted(() => {
  void load();
  void loadMemories();
});
</script>

<template>
  <div class="page">
    <PageHeader
      :title="pageTitle('settings')"
      :subtitle="pageSubtitle('settings')"
    />

    <div class="save-bar">
      <span v-if="saveStatus === 'saving'" class="save-tag saving">{{ t('common.saving') }}</span>
      <span v-else-if="saveStatus === 'saved'" class="save-tag ok">{{ t('common.saved') }}</span>
      <span v-else-if="saveStatus === 'error'" class="save-tag bad">{{ t('common.saveFailed') }}</span>
      <button type="button" class="link-help" @click="openApiModal">{{ t('modals.apiHelp') }}</button>
    </div>

    <div v-if="loading" class="card">{{ t('common.loading') }}</div>

    <template v-else>
      <div class="card">
        <div class="card-head">
          <h3>{{ t('settings.llmTitle') }}</h3>
          <button type="button" class="btn-ghost sm" @click="addLlmProfile">{{ t('settings.addModel') }}</button>
        </div>
        <p class="hint">{{ t('settings.llmHint') }}</p>

        <div v-for="p in llmProfiles" :key="p.id" class="llm-card" :class="{ active: activeLlmId === p.id }">
          <div class="llm-card-head">
            <label class="radio">
              <input v-model="activeLlmId" type="radio" :value="p.id" />
              <span>{{ activeLlmId === p.id ? t('settings.activeNow') : t('settings.setActive') }}</span>
            </label>
            <div class="llm-actions">
              <select class="preset-select" @change="onPresetPick(p, $event)">
                <option value="">{{ t('settings.presetPick') }}</option>
                <option v-for="pr in LLM_PROVIDER_PRESETS" :key="pr.label" :value="pr.label">{{ pr.label }}</option>
              </select>
              <button type="button" class="btn-ghost sm" :disabled="llmTest[p.id]?.testing" @click="testLlm(p.id)">
                {{ llmTest[p.id]?.testing ? t('settings.testing') : t('settings.testConn') }}
              </button>
              <button v-if="llmProfiles.length > 1" type="button" class="link-del" @click="removeLlmProfile(p.id)">{{ t('common.delete') }}</button>
            </div>
          </div>
          <div class="field-row">
            <div class="field">
              <label>{{ t('settings.displayName') }}</label>
              <input v-model="p.name" :placeholder="t('settings.namePh')" />
            </div>
            <div class="field">
              <label>{{ t('settings.modelId') }}</label>
              <input v-model="p.model" :placeholder="t('settings.modelPh')" />
            </div>
          </div>
          <div class="field">
            <label>{{ t('settings.apiUrl') }}</label>
            <input v-model="p.base_url" placeholder="https://api.deepseek.com" />
          </div>
          <div class="field">
            <label>{{ t('settings.apiKey') }}</label>
            <input
              v-model="p.api_key"
              type="password"
              autocomplete="off"
              :placeholder="p.api_key_set ? t('common.overwriteKey') : 'sk-...'"
            />
          </div>
          <p v-if="llmTest[p.id]" class="test-msg" :class="{ ok: llmTest[p.id].ok, bad: !llmTest[p.id].ok }">
            {{ llmTest[p.id].message }}
          </p>
        </div>
      </div>

      <div class="card">
        <h3>{{ t('settings.keysTitle') }}</h3>
        <p class="hint">{{ t('settings.keysHint') }}</p>
        <div v-for="plat in PLATFORM_OPTIONS" :key="plat" class="key-row">
          <span class="key-name">{{ plat }}</span>
          <input
            v-model="keyInputs[plat]"
            type="password"
            autocomplete="off"
            :placeholder="keyStatus[plat]?.set ? t('common.overwriteKey') : t('common.pasteKey')"
          />
          <button type="button" class="btn-ghost sm" :disabled="keyTest[plat]?.testing" @click="testKey(plat)">
            {{ keyTest[plat]?.testing ? t('settings.validating') : t('settings.test') }}
          </button>
          <span v-if="keyTest[plat]" class="key-test" :class="{ ok: keyTest[plat].ok, bad: !keyTest[plat].ok }">
            {{ keyTest[plat].ok ? '✓ ' : '✕ ' }}{{ keyTest[plat].message }}
          </span>
          <span v-else-if="keyStatus[plat]?.set" class="key-test ok">{{ t('common.configured') }}</span>
          <span v-else class="key-test bad">{{ t('common.notFilled') }}</span>
        </div>
      </div>

      <div class="card">
        <h3>{{ t('settings.skillsTitle') }}</h3>
        <p class="hint">{{ t('settings.skillsHint') }}</p>
        <textarea
          v-model="newSkill"
          rows="2"
          class="skill-input"
          :placeholder="t('settings.skillPh')"
        />
        <ul v-if="memories.length" class="memory-list">
          <li v-for="m in memories" :key="m.id">
            <textarea
              v-model="skillDrafts[m.id]"
              rows="2"
              class="skill-edit"
              @input="scheduleSkillEdit(m.id)"
            />
            <button type="button" class="link-del" @click="removeSkill(m.id)">{{ t('common.delete') }}</button>
          </li>
        </ul>
        <p v-else class="hint">{{ t('settings.noSkills') }}</p>
      </div>
    </template>

    <p v-if="error" class="page-msg error">{{ error }}</p>
  </div>
</template>

<style scoped lang="scss">
.page { padding: 20px 24px 100px; max-width: 820px; }

.save-bar {
  display: flex; align-items: center; gap: 12px; margin-bottom: 12px; flex-wrap: wrap;
}
.save-tag {
  font-size: 12px; padding: 4px 10px; border-radius: 6px;
  &.idle { color: var(--color-text-secondary); background: var(--color-bg-page); }
  &.saving { color: #b45309; background: #fffbeb; }
  &.ok { color: #059669; background: #ecfdf5; }
  &.bad { color: #dc2626; background: #fef2f2; }
}
.link-help {
  border: none; background: none; color: var(--color-primary); font-size: 12px; cursor: pointer;
}

.card {
  background: #fff; border: 1px solid var(--color-border); border-radius: var(--radius-md);
  padding: 24px; box-shadow: var(--shadow-sm); margin-bottom: 16px;
  h3 { font-size: 15px; margin: 0; }
}
.card-head { display: flex; align-items: center; justify-content: space-between; margin-bottom: 8px; }

.hint {
  font-size: 12px; color: var(--color-text-secondary); line-height: 1.6; margin: 0 0 14px;
}

.field { margin-bottom: 12px;
  label { display: block; font-size: 12px; color: var(--color-text-secondary); margin-bottom: 6px; }
  input { width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
}
.field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }

.llm-card {
  border: 1px solid var(--color-border-light); border-radius: 10px; padding: 14px 16px; margin-bottom: 12px;
  &.active { border-color: rgba(74, 144, 217, 0.45); background: rgba(74, 144, 217, 0.04); }
}
.llm-card-head {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px;
}
.radio { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 600; cursor: pointer; }
.llm-actions { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; }
.preset-select { padding: 6px 8px; border: 1px solid var(--color-border); border-radius: 6px; font-size: 12px; }
.test-msg { font-size: 12px; margin: 0; &.ok { color: #059669; } &.bad { color: #dc2626; } }

.btn-ghost.sm { padding: 6px 12px; font-size: 12px; margin-top: 0; }
.btn-ghost {
  border: 1px solid var(--color-border); background: #fff; border-radius: 8px; cursor: pointer;
  &:disabled { opacity: 0.6; }
}

.key-row {
  display: flex; align-items: center; gap: 10px; margin-bottom: 10px;
  .key-name { width: 76px; font-size: 13px; font-weight: 600; flex: none; }
  input { flex: 1; padding: 8px 12px; border: 1px solid var(--color-border); border-radius: 8px; font-size: 13px; }
  .key-test { font-size: 12px; flex: none; min-width: 64px;
    &.ok { color: #059669; } &.bad { color: #dc2626; }
  }
}

.skill-input, .skill-edit {
  width: 100%; padding: 10px 12px; border: 1px solid var(--color-border); border-radius: 8px;
  font-size: 13px; font-family: inherit; resize: vertical;
}

.memory-list {
  list-style: none; margin: 12px 0 0; padding: 0;
  li { display: flex; gap: 10px; align-items: flex-start; margin-bottom: 10px; }
  .skill-edit { flex: 1; }
}

.link-del {
  border: none; background: none; color: #dc2626; cursor: pointer; font-size: 12px; flex: none; padding-top: 10px;
}

.page-msg { margin-top: 12px; font-size: 12px; &.error { color: #dc2626; } }

@media (max-width: 640px) {
  .field-row { grid-template-columns: 1fr; }
}
</style>
