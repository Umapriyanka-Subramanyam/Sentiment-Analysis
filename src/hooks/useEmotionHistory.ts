import { useState, useCallback, useEffect } from "react";

/** Each history entry stores a snapshot of all modality results */
export interface HistoryEntry {
  id: string;
  timestamp: string;
  video: { emotion: string; confidence: number } | null;
  audio: { emotion: string; confidence: number; transcript?: string } | null;
  text: { sentiment: string; confidence: number; reasoning: string } | null;
}

const STORAGE_KEY = "emotion_history";
const MAX_ENTRIES = 5;

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function useEmotionHistory() {
  const [history, setHistory] = useState<HistoryEntry[]>(loadHistory);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(history));
  }, [history]);

  const addEntry = useCallback(
    (entry: Omit<HistoryEntry, "id" | "timestamp">) => {
      const newEntry: HistoryEntry = {
        ...entry,
        id: crypto.randomUUID(),
        timestamp: new Date().toISOString(),
      };
      setHistory((prev) => [newEntry, ...prev].slice(0, MAX_ENTRIES));
    },
    []
  );

  const clearHistory = useCallback(() => {
    setHistory([]);
    localStorage.removeItem(STORAGE_KEY);
  }, []);

  return { history, addEntry, clearHistory };
}
