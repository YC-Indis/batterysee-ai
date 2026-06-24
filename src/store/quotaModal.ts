type QuotaDetail = { message: string; platforms?: string[] };

let openFn: ((d: QuotaDetail) => void) | null = null;

export function registerQuotaModal(fn: (d: QuotaDetail) => void) {
  openFn = fn;
}

export function showQuotaModal(detail: QuotaDetail) {
  openFn?.(detail);
}

export function isQuotaError(text: string): boolean {
  return /429|额度|quota|subscription|exceeded|超出|limit|未订阅/i.test(text);
}
