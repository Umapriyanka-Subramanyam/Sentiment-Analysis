import { motion } from "framer-motion";
import { History, Trash2 } from "lucide-react";
import type { HistoryEntry } from "@/hooks/useEmotionHistory";
import { EMOTION_ICONS } from "@/types/emotion";

interface EmotionHistoryProps {
  history: HistoryEntry[];
  onClear: () => void;
}

const EmotionHistory = ({ history, onClear }: EmotionHistoryProps) => {
  if (history.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-card border border-border rounded-lg p-5"
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-display font-bold text-foreground uppercase tracking-wider">
            Recent Results
          </h3>
          <span className="text-[10px] text-muted-foreground font-display">
            ({history.length}/5)
          </span>
        </div>
        <button
          onClick={onClear}
          className="text-[10px] font-display text-muted-foreground hover:text-destructive flex items-center gap-1 transition-colors"
        >
          <Trash2 className="w-3 h-3" /> Clear
        </button>
      </div>

      <div className="space-y-2">
        {history.map((entry) => {
          const time = new Date(entry.timestamp).toLocaleTimeString("en-US", {
            hour: "2-digit",
            minute: "2-digit",
          });
          return (
            <div
              key={entry.id}
              className="bg-secondary/30 rounded-md px-3 py-2 flex items-center gap-3 text-xs"
            >
              <span className="text-muted-foreground font-display w-14 shrink-0">{time}</span>
              {entry.video && (
                <span className="text-foreground" title="Video">
                  {EMOTION_ICONS[entry.video.emotion] || "👁️"} {entry.video.emotion}
                </span>
              )}
              {entry.audio && (
                <span className="text-foreground" title="Audio">
                  {EMOTION_ICONS[entry.audio.emotion] || "🎤"} {entry.audio.emotion}
                </span>
              )}
              {entry.text && (
                <span className="text-foreground" title="Text">
                  {EMOTION_ICONS[entry.text.sentiment] || "📝"} {entry.text.sentiment}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </motion.div>
  );
};

export default EmotionHistory;
