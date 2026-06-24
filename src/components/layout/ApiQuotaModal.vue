<script setup lang="ts">
import { ref } from 'vue';
import { useI18n } from '../../i18n';

const { t } = useI18n();
const visible = ref(false);
const message = ref('');
const platforms = ref<string[]>([]);

const isWin = /Win/i.test(navigator.platform) || navigator.userAgent.includes('Windows');

function open(detail: { message: string; platforms?: string[] }) {
  message.value = detail.message;
  platforms.value = detail.platforms ?? [];
  visible.value = true;
}

function close() {
  visible.value = false;
}

defineExpose({ open, close });
</script>

<template>
  <div v-if="visible" class="mask" role="dialog" aria-modal="true">
    <div class="panel">
      <h3>{{ t('modals.quota.title') }}</h3>
      <p class="lead">{{ t('modals.quota.lead') }}</p>
      <p v-if="platforms.length" class="platforms">{{ t('modals.quota.platforms', { list: platforms.join('、') }) }}</p>
      <pre v-if="message" class="err-detail">{{ message }}</pre>
      <ol class="steps">
        <li>{{ t('modals.quota.step1') }}</li>
        <li>{{ t('modals.quota.step2') }}</li>
        <li>{{ t('modals.quota.step3') }}</li>
      </ol>
      <p class="hint-cmd">
        {{ isWin ? 'Windows：.\\start-dev.ps1 -Restart' : 'Mac：./start-dev.sh --restart' }}
      </p>
      <div class="actions">
        <button class="btn-primary" @click="close">{{ t('common.gotIt') }}</button>
      </div>
    </div>
  </div>
</template>

<style scoped lang="scss">
.mask {
  position: fixed; inset: 0; z-index: 210;
  background: rgba(15, 23, 42, 0.45);
  display: flex; align-items: center; justify-content: center; padding: 20px;
}
.panel {
  width: min(480px, 100%); background: #fff; border-radius: 12px; padding: 22px 24px;
  box-shadow: 0 20px 50px rgba(0,0,0,.15);
  h3 { margin: 0 0 10px; font-size: 17px; color: #dc2626; }
}
.lead { font-size: 13px; color: var(--color-text-secondary); line-height: 1.6; margin: 0 0 12px; }
.platforms { font-size: 13px; font-weight: 600; margin: 0 0 8px; }
.err-detail {
  font-size: 11px; background: #fef2f2; color: #991b1b; padding: 10px; border-radius: 8px;
  white-space: pre-wrap; margin: 0 0 12px; max-height: 100px; overflow: auto;
}
.steps { margin: 0 0 12px; padding-left: 20px; font-size: 13px; line-height: 1.7; }
.hint-cmd { font-size: 12px; color: var(--color-text-placeholder); margin: 0 0 16px; }
.actions { display: flex; justify-content: flex-end; }
.btn-primary {
  padding: 9px 18px; border: none; background: var(--color-primary); color: #fff;
  border-radius: 8px; cursor: pointer; font-size: 13px;
}
</style>
