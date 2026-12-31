import { createHighlighter } from 'shiki';
import type { Highlighter } from 'shiki';

let highlighterPromise: Promise<Highlighter> | null = null;

function getHighlighter(): Promise<Highlighter> {
  if (!highlighterPromise) {
    highlighterPromise = createHighlighter({
      themes: ['vitesse-light', 'vesper'],
      langs: ['typescript', 'javascript', 'vue', 'json', 'bash'],
    });
  }
  return highlighterPromise;
}

export function useShiki() {
  const highlighted = ref<string>('');
  const isReady = ref(false);

  async function highlight(code: string, lang = 'typescript'): Promise<string> {
    const highlighter = await getHighlighter();
    return highlighter.codeToHtml(code, {
      lang,
      themes: {
        light: 'vitesse-light',
        dark: 'vesper',
      },
    });
  }

  async function highlightReactive(code: string, lang = 'typescript'): Promise<void> {
    highlighted.value = await highlight(code, lang);
    isReady.value = true;
  }

  return {
    highlight,
    highlighted,
    highlightReactive,
    isReady,
  };
}
