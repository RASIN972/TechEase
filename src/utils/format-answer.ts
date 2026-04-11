export interface AnswerLine {
  id: number;
  stepNumber: number | null;
  body: string;
}

export interface AnswerSections {
  /** Short preview (phrases joined with ->); null if legacy format without headers */
  summary: string | null;
  /** Numbered steps and any trailing notes */
  fullText: string;
}

const STEP_REGEX = /^\s*(\d+)\.\s*(.*)$/;

/**
 * Splits model output into ### SUMMARY and ### FULL STEPS when present.
 * Legacy answers without those headers return summary: null and fullText: entire string.
 */
export function parseAnswerSections(raw: string): AnswerSections {
  const text = raw.trim();
  const match = text.match(
    /^###\s*SUMMARY\s*\n([\s\S]*?)\n\s*###\s*FULL STEPS\s*\n([\s\S]*)/i,
  );
  if (!match) {
    return { summary: null, fullText: text };
  }
  const summary = match[1].trim();
  const fullText = match[2].trim();
  if (!summary || !fullText) {
    return { summary: null, fullText: text };
  }
  return { summary, fullText };
}

/** Removes **bold** markers from model text for TTS. */
export function stripBoldMarkers(text: string): string {
  return text.replace(/\*\*([^*]+)\*\*/g, '$1');
}

/** Splits text into alternating plain / bold segments for **word** markup. */
export function splitBoldSegments(text: string): { bold: boolean; text: string }[] {
  const segments: { bold: boolean; text: string }[] = [];
  const re = /\*\*([^*]+)\*\*/g;
  let lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    if (m.index > lastIndex) {
      segments.push({ bold: false, text: text.slice(lastIndex, m.index) });
    }
    segments.push({ bold: true, text: m[1] });
    lastIndex = m.index + m[0].length;
  }
  if (lastIndex < text.length) {
    segments.push({ bold: false, text: text.slice(lastIndex) });
  }
  if (segments.length === 0) {
    return [{ bold: false, text }];
  }
  return segments;
}

/** Strips section headers for text-to-speech so "### SUMMARY" is not read aloud. */
export function getPlainSpeechText(raw: string): string {
  const { summary, fullText } = parseAnswerSections(raw);
  if (summary == null) {
    return stripBoldMarkers(raw.trim());
  }
  const summaryForSpeech = stripBoldMarkers(summary).replace(/\s*->\s*/g, '. ');
  return `${summaryForSpeech}. ${stripBoldMarkers(fullText)}`.replace(/\s+/g, ' ').trim();
}

export function parseAnswerLines(text: string): AnswerLine[] {
  const lines = text.split('\n');
  const result: AnswerLine[] = [];
  let seq = 0;

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (trimmed.length === 0) continue;

    const match = STEP_REGEX.exec(trimmed);
    if (match) {
      result.push({
        id: seq++,
        stepNumber: parseInt(match[1], 10),
        body: match[2],
      });
    } else {
      result.push({ id: seq++, stepNumber: null, body: trimmed });
    }
  }

  return result;
}
