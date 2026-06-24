import { reactive, readonly } from 'vue';
import { fetchCollectJob, fetchActiveCollectJob, startCollectJob, type CollectJob, type CollectResult } from '../api/collect';
import type { UnifiedPost } from '../types/post';

const state = reactive({
  jobId: null as number | null,
  status: '' as string,
  progress: { done: 0, total: 0, message: '' },
  error: '',
  result: null as CollectResult | null,
  collectedPosts: [] as UnifiedPost[],
  polling: false,
});

let timer: ReturnType<typeof setInterval> | null = null;

function applyJob(job: CollectJob | null) {
  if (!job) {
    state.jobId = null;
    state.status = '';
    state.progress = { done: 0, total: 0, message: '' };
    state.error = '';
    return;
  }
  state.jobId = job.jobId;
  state.status = job.status;
  state.progress = job.progress || { done: 0, total: 0, message: '' };
  state.error = job.error || '';
  if (job.status === 'done' && job.result) {
    state.result = job.result;
    state.collectedPosts = job.result.posts ?? [];
  }
}

async function pollOnce() {
  if (!state.jobId) return;
  try {
    const job = await fetchCollectJob(state.jobId);
    applyJob(job);
    if (job.status === 'done' || job.status === 'failed') {
      stopPolling();
    }
  } catch {
    /* ignore transient network errors while polling */
  }
}

function startPolling() {
  if (timer) return;
  state.polling = true;
  timer = setInterval(pollOnce, 2000);
}

function stopPolling() {
  if (timer) {
    clearInterval(timer);
    timer = null;
  }
  state.polling = false;
}

export async function initCollectJobWatcher() {
  try {
    const { job } = await fetchActiveCollectJob();
    if (job && (job.status === 'pending' || job.status === 'running')) {
      applyJob(job);
      startPolling();
    } else if (job?.status === 'done') {
      applyJob(job);
    }
  } catch {
    /* API offline */
  }
}

export async function launchCollect(
  items: Parameters<typeof startCollectJob>[0],
  platforms: string[],
  topN: number,
  days: number,
) {
  state.result = null;
  state.collectedPosts = [];
  state.error = '';
  const { jobId } = await startCollectJob(items, platforms, topN, days);
  state.jobId = jobId;
  state.status = 'pending';
  state.progress = { done: 0, total: 1, message: '排队中…' };
  startPolling();
  await pollOnce();
  return jobId;
}

export function clearCollectDisplay() {
  state.result = null;
  state.collectedPosts = [];
}

export function useCollectJob() {
  return {
    state: readonly(state),
    launchCollect,
    initCollectJobWatcher,
    stopPolling,
  };
}

export const collectJobState = readonly(state);
