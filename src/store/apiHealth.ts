import { reactive } from 'vue';
import { API_BASE } from '../api/config';

export const apiHealthState = reactive({
  connected: null as boolean | null,
  checking: false,
  lastCheckedAt: null as string | null,
  showModal: false,
  userDismissed: false,
});

let watcherStarted = false;
let intervalId: ReturnType<typeof setInterval> | null = null;

export async function checkApiHealth(silent = false): Promise<boolean> {
  if (!silent) apiHealthState.checking = true;
  try {
    const res = await fetch(`${API_BASE}/health`, { cache: 'no-store' });
    const ok = res.ok;
    apiHealthState.connected = ok;
    apiHealthState.lastCheckedAt = new Date().toISOString();
    if (!ok && !apiHealthState.userDismissed) {
      apiHealthState.showModal = true;
    }
    if (ok) {
      apiHealthState.showModal = false;
      apiHealthState.userDismissed = false;
    }
    return ok;
  } catch {
    apiHealthState.connected = false;
    apiHealthState.lastCheckedAt = new Date().toISOString();
    if (!apiHealthState.userDismissed) {
      apiHealthState.showModal = true;
    }
    return false;
  } finally {
    apiHealthState.checking = false;
  }
}

export function dismissApiModal() {
  apiHealthState.showModal = false;
  apiHealthState.userDismissed = true;
}

export function openApiModal() {
  apiHealthState.showModal = true;
  apiHealthState.userDismissed = false;
}

export function startApiHealthWatcher() {
  if (watcherStarted) return;
  watcherStarted = true;
  void checkApiHealth(true);
  intervalId = setInterval(() => { void checkApiHealth(true); }, 20000);
}

export function stopApiHealthWatcher() {
  if (intervalId) clearInterval(intervalId);
  intervalId = null;
  watcherStarted = false;
}
