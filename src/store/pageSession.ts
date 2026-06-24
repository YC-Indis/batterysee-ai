import { reactive, watch } from 'vue';
import type { PageId } from '../types/navigation';

const STORAGE_KEY = 'batterysee-page-session';

interface TrendRadarSession {
  topicInput: string;
  reportText: string;
}

interface ContentOpportunitySession {
  selectedTag: string;
  strategyText: string;
}

interface TopicRecommendationSession {
  topic: string;
  angle: string;
  previewText: string;
}

interface ContentProductionSession {
  referenceText: string;
  previewText: string;
}

interface SessionData {
  trendRadar: TrendRadarSession;
  contentOpportunity: ContentOpportunitySession;
  topicRecommendation: TopicRecommendationSession;
  contentProduction: ContentProductionSession;
}

function defaultSession(): SessionData {
  return {
    trendRadar: { topicInput: '', reportText: '' },
    contentOpportunity: { selectedTag: '', strategyText: '' },
    topicRecommendation: { topic: '', angle: '', previewText: '' },
    contentProduction: { referenceText: '', previewText: '' },
  };
}

function loadFromStorage(): SessionData {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultSession();
    return { ...defaultSession(), ...JSON.parse(raw) };
  } catch {
    return defaultSession();
  }
}

export const pageSession = reactive(loadFromStorage());

watch(
  pageSession,
  () => {
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(pageSession));
    } catch {
      /* quota exceeded */
    }
  },
  { deep: true },
);

export function usePageSession(_page: PageId) {
  return pageSession;
}
