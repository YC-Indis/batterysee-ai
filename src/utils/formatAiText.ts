/** 将 LLM 输出整理为便于阅读的纯文本（去掉 markdown/json 壳） */
export function formatAiText(raw: string): string {
  let text = (raw || '').trim();
  if (!text) return '';

  // 去掉 ```json / ```markdown 代码块外壳，保留内部或前后正文
  text = text.replace(/```(?:json|markdown|md|text)?\s*\n?([\s\S]*?)```/gi, (_, inner) => {
    const body = (inner as string).trim();
    if (body.startsWith('{') || body.startsWith('[')) {
      try {
        const parsed = JSON.parse(body);
        if (typeof parsed === 'object' && parsed !== null) {
          return flattenJsonToText(parsed);
        }
      } catch {
        /* keep as-is */
      }
    }
    return body;
  });

  // 独立 JSON 对象 → 可读段落
  if (/^\s*[\[{]/.test(text)) {
    try {
      const parsed = JSON.parse(text);
      text = flattenJsonToText(parsed);
    } catch {
      /* not pure json */
    }
  }

  // Markdown 标题 → 纯文本行
  text = text.replace(/^#{1,6}\s+/gm, '');
  // 粗体/斜体
  text = text.replace(/\*\*([^*]+)\*\*/g, '$1');
  text = text.replace(/\*([^*]+)\*/g, '$1');
  text = text.replace(/__([^_]+)__/g, '$1');
  text = text.replace(/_([^_]+)_/g, '$1');
  // 列表符号统一
  text = text.replace(/^[\s]*[-*+]\s+/gm, '· ');
  text = text.replace(/^[\s]*\d+\.\s+/gm, (m) => m.trim() + ' ');

  return text.replace(/\n{3,}/g, '\n\n').trim();
}

function flattenJsonToText(data: unknown, depth = 0): string {
  if (data == null) return '';
  if (typeof data === 'string') return data;
  if (typeof data === 'number' || typeof data === 'boolean') return String(data);
  if (Array.isArray(data)) {
    return data
      .map(item => flattenJsonToText(item, depth + 1))
      .filter(Boolean)
      .join('\n');
  }
  if (typeof data === 'object') {
    const obj = data as Record<string, unknown>;
    const lines: string[] = [];
    const priority = ['summary', 'title', 'content', 'text', 'analysis', 'report', 'conclusion', 'recommendations'];
    for (const key of priority) {
      if (key in obj && obj[key]) {
        const v = flattenJsonToText(obj[key], depth + 1);
        if (v) lines.push(v);
      }
    }
    for (const [k, v] of Object.entries(obj)) {
      if (priority.includes(k)) continue;
      const val = flattenJsonToText(v, depth + 1);
      if (!val) continue;
      if (depth === 0 && typeof v === 'object' && v !== null && !Array.isArray(v)) {
        lines.push(`${k}：\n${val}`);
      } else if (depth === 0) {
        lines.push(`${k}：${val}`);
      } else {
        lines.push(val);
      }
    }
    return lines.join('\n\n');
  }
  return String(data);
}
