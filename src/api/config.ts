/** 开发环境走 Vite proxy；生产可设 VITE_API_BASE=http://127.0.0.1:8000 */
export const API_BASE = (import.meta.env.VITE_API_BASE as string | undefined) ?? '';
