<script setup lang="ts">
import { computed, ref } from 'vue';
import {
  apiHealthState,
  checkApiHealth,
  dismissApiModal,
} from '../../store/apiHealth';
import { useI18n } from '../../i18n';

const { t } = useI18n();
const retrying = ref(false);
const isWin = computed(() => /Win/i.test(navigator.platform) || navigator.userAgent.includes('Windows'));

const startCmd = computed(() => (isWin.value ? '.\\start-dev.ps1 -Restart' : './start-dev.sh --restart'));
const statusCmd = computed(() => (isWin.value ? '.\\status-dev.ps1' : './status-dev.sh'));
const logHint = computed(() => (isWin.value ? 'server\\logs\\api.err.log' : 'server/logs/api.err.log'));

async function retry() {
  retrying.value = true;
  try {
    await checkApiHealth();
  } finally {
    retrying.value = false;
  }
}

function copyCmd(cmd: string) {
  void navigator.clipboard?.writeText(cmd);
}
</script>

<template>
  <div v-if="apiHealthState.showModal" class="mask" role="dialog" aria-modal="true">
    <div class="panel">
      <h3>{{ t('modals.api.title') }}</h3>
      <p class="lead">{{ t('modals.api.lead') }}</p>

      <ol class="steps">
        <li>{{ t('modals.api.step1') }}</li>
        <li>
          {{ t('modals.api.step2') }}
          <code class="cmd">{{ startCmd }}</code>
          <button type="button" class="link" @click="copyCmd(startCmd)">{{ t('common.copy') }}</button>
        </li>
        <li>
          {{ t('modals.api.step3') }}
          <code class="cmd">{{ statusCmd }}</code>
          <button type="button" class="link" @click="copyCmd(statusCmd)">{{ t('common.copy') }}</button>
          {{ t('modals.api.step3Suffix') }}
        </li>
        <li>{{ t('modals.api.step4', { log: logHint }) }}</li>
        <li>{{ t('modals.api.step5') }}</li>
      </ol>

      <div class="actions">
        <button class="btn-primary" :disabled="retrying" @click="retry">
          {{ retrying ? t('common.checking') : t('common.retry') }}
        </button>
        <button class="btn-ghost" @click="dismissApiModal">{{ t('common.tryLater') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mask {
  position: fixed; inset: 0; z-index: 200;
  background: rgba(15, 23, 42, 0.45);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}

.panel {
  width: min(520px, 100%);
  background: #fff; border-radius: 12px; padding: 22px 24px;
  box-shadow: 0 20px 50px rgba(0,0,0,.15);
  h3 { margin: 0 0 10px; font-size: 17px; }
}

.lead { font-size: 13px; color: var(--color-text-secondary); line-height: 1.6; margin: 0 0 14px; }

.steps {
  margin: 0 0 18px; padding-left: 20px; font-size: 13px; line-height: 1.7;
  li { margin-bottom: 8px; }
  code { background: var(--color-bg-page); padding: 1px 6px; border-radius: 4px; font-size: 12px; }
  .cmd { display: inline-block; margin-top: 4px; }
}

.link {
  margin-left: 8px; border: none; background: none; color: var(--color-primary);
  cursor: pointer; font-size: 12px;
}

.actions { display: flex; gap: 10px; flex-wrap: wrap; }

.btn-primary, .btn-ghost {
  padding: 9px 16px; border-radius: 8px; font-size: 13px; cursor: pointer;
  &:disabled { opacity: 0.6; }
}
.btn-primary { border: none; background: var(--color-primary); color: #fff; }
.btn-ghost { border: 1px solid var(--color-border); background: #fff; }
</style>
