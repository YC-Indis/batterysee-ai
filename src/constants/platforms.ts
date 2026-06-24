/** 采集 / 检索支持的四大社媒平台（与后端 collector.SUPPORTED_PLATFORMS 一致） */
export const COLLECT_PLATFORMS = ['YouTube', 'X', 'TikTok', 'LinkedIn'] as const;
export type CollectPlatform = (typeof COLLECT_PLATFORMS)[number];

/** 内容生产可选平台 */
export const PRODUCTION_PLATFORMS = ['TikTok', 'YouTube', 'X', 'LinkedIn'] as const;
