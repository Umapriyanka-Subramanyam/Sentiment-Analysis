import { useState, useCallback, useRef } from "react";
import { motion } from "framer-motion";
import { Brain, Activity, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import VideoEmotion from "@/components/VideoEmotion";
import AudioEmotion from "@/components/AudioEmotion";
import TextSentiment from "@/components/TextSentiment";
import EmotionReport from "@/components/EmotionReport";
import EmotionHistory from "@/components/EmotionHistory";
import { useEmotionHistory } from "@/hooks/useEmotionHistory";

const Index = () => {
  // Latest results from each modality
  const [videoResult, setVideoResult] = useState<{ emotion: string; confidence: number } | null>(null);
  const [audioResult, setAudioResult] = useState<{ emotion: string; confidence: number; transcript?: string } | null>(null);
  const [textResult, setTextResult] = useState<{ sentiment: string; confidence: number; reasoning: string } | null>(null);
  const [resetKey, setResetKey] = useState(0);
  const { history, addEntry, clearHistory } = useEmotionHistory();

  // Throttle video results to avoid excessive state updates
  const lastVideoUpdate = useRef(0);

  const handleVideoResult = useCallback((emotion: string, confidence: number) => {
    const now = Date.now();
    if (now - lastVideoUpdate.current < 1000) return; // Max 1 update/sec
    lastVideoUpdate.current = now;
    setVideoResult({ emotion, confidence });
  }, []);

  const handleAudioResult = useCallback((emotion: string, confidence: number, transcript?: string) => {
    setAudioResult({ emotion, confidence, transcript });
  }, []);

  const handleTextResult = useCallback((sentiment: string, confidence: number, reasoning: string) => {
    setTextResult({ sentiment, confidence, reasoning });
  }, []);

  /** Save current results to history */
  const handleSaveToHistory = useCallback(() => {
    if (!videoResult && !audioResult && !textResult) {
      toast.warning("No results to save. Run at least one analysis first.");
      return;
    }
    addEntry({
      video: videoResult,
      audio: audioResult,
      text: textResult,
    });
    toast.success("Results saved to history");
  }, [videoResult, audioResult, textResult, addEntry]);

  /** Reset all modalities */
  const handleReset = useCallback(() => {
    setVideoResult(null);
    setAudioResult(null);
    setTextResult(null);
    setResetKey((k) => k + 1);
    toast.info("All results cleared");
  }, []);

  return (
    <div className="min-h-screen bg-background grid-bg">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="container max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Brain className="w-5 h-5 text-primary" />
            <h1 className="text-sm font-display font-bold text-foreground uppercase tracking-wider">
              Emotion Lens
            </h1>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={handleSaveToHistory}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-display uppercase tracking-wider font-semibold bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
            >
              <Save className="w-3 h-3" /> Save
            </button>
            <button
              onClick={handleReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[10px] font-display uppercase tracking-wider font-semibold bg-destructive/10 text-destructive border border-destructive/20 hover:bg-destructive/20 transition-colors"
            >
              <RotateCcw className="w-3 h-3" /> Reset
            </button>
            <div className="flex items-center gap-2">
              <Activity className="w-3.5 h-3.5 text-success animate-pulse-glow" />
              <span className="text-[10px] font-display text-muted-foreground uppercase tracking-wider">
                System Active
              </span>
            </div>
          </div>
        </div>
      </header>

      {/* Main dashboard */}
      <main className="container max-w-7xl mx-auto px-4 py-6">
        {/* Info banner */}
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-card border border-border rounded-lg px-4 py-3 mb-6 flex items-center gap-3"
        >
          <div className="w-1 h-8 rounded-full bg-primary" />
          <div>
            <p className="text-xs font-display text-foreground font-semibold">Independent Modality Analysis</p>
            <p className="text-[11px] text-muted-foreground">
              Each modality (Video, Audio, Text) operates independently — no fusion or combined scoring.
            </p>
          </div>
        </motion.div>

        {/* Three panels */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
            <VideoEmotion onResult={handleVideoResult} resetKey={resetKey} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <AudioEmotion onResult={handleAudioResult} resetKey={resetKey} />
          </motion.div>
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <TextSentiment onResult={handleTextResult} resetKey={resetKey} />
          </motion.div>
        </div>

        {/* Report & History section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mt-6">
          <EmotionReport
            data={{
              video: videoResult,
              audio: audioResult,
              text: textResult,
            }}
          />
          <EmotionHistory history={history} onClear={clearHistory} />
        </div>

        {/* Footer */}
        <div className="mt-8 text-center">
          <p className="text-[10px] font-display text-muted-foreground uppercase tracking-widest">
            Browser-based ML • face-api.js • Web Speech API • Sentiment Analysis
          </p>
        </div>
      </main>
    </div>
  );
};

export default Index;
