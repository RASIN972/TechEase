export type AskTopicId = 'wifi' | 'apps' | 'photos' | 'calls' | 'other';

export type AskTopic = {
  id: AskTopicId;
  label: string;
  followUpPrompt: string;
  detailPlaceholder: string;
};

/** Senior-friendly topic chips — tap first, then describe the issue before AI runs. */
export const ASK_TOPICS: AskTopic[] = [
  {
    id: 'wifi',
    label: 'Wi-Fi',
    followUpPrompt: "What's wrong or broken with Wi-Fi?",
    detailPlaceholder: "e.g. won't connect, keeps dropping…",
  },
  {
    id: 'apps',
    label: 'Apps',
    followUpPrompt: "What's wrong or broken with your apps?",
    detailPlaceholder: "e.g. won't open, keeps crashing…",
  },
  {
    id: 'photos',
    label: 'Photos',
    followUpPrompt: "What's wrong or broken with Photos?",
    detailPlaceholder: "e.g. can't find pictures, won't sync…",
  },
  {
    id: 'calls',
    label: 'Calls & Texts',
    followUpPrompt: "What's wrong or broken with calls or texts?",
    detailPlaceholder: "e.g. can't hear, messages won't send…",
  },
  {
    id: 'other',
    label: 'Something Else',
    followUpPrompt: 'What do you need help with?',
    detailPlaceholder: 'Describe your iPhone problem…',
  },
];

export function findAskTopic(id: AskTopicId | null): AskTopic | null {
  if (!id) return null;
  return ASK_TOPICS.find((t) => t.id === id) ?? null;
}

/** Combines topic + detail into one clear question for the AI. */
export function buildAskQuestion(topic: AskTopic | null, detail: string): string {
  const trimmed = detail.trim();
  if (!topic || topic.id === 'other') return trimmed;
  return `I need help with ${topic.label} on my iPhone. ${trimmed}`;
}
