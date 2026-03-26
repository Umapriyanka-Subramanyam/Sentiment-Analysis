import { useState, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Type, Send } from "lucide-react";
import Sentiment from "sentiment";
import { toast } from "sonner";
import PanelHeader from "./PanelHeader";
import EmotionBar from "./EmotionBar";
import { EMOTION_COLORS, EMOTION_ICONS, type TextSentimentResult } from "@/types/emotion";

const sentimentAnalyzer = new Sentiment();

function analyzeText(text: string): TextSentimentResult | null {
  if (!text.trim()) return null;

  const result = sentimentAnalyzer.analyze(text);
  const score = result.comparative;

  let sentiment: TextSentimentResult["sentiment"];
  let confidence: number;
  let reasoning: string;

  if (score > 0.1) {
    sentiment = "Positive";
    confidence = Math.min(0.98, 0.55 + score * 0.25);
    const posWords = result.positive.join(", ");
    reasoning = `The text conveys a positive tone${posWords ? ` through words like "${posWords}"` : ""}. The overall sentiment score is ${result.score} with comparative strength of ${score.toFixed(3)}.`;
  } else if (score < -0.1) {
    sentiment = "Negative";
    confidence = Math.min(0.98, 0.55 + Math.abs(score) * 0.25);
    const negWords = result.negative.join(", ");
    reasoning = `The text expresses negative sentiment${negWords ? ` through words like "${negWords}"` : ""}. The overall sentiment score is ${result.score} with comparative strength of ${score.toFixed(3)}.`;
  } else {
    sentiment = "Neutral";
    confidence = 0.6 + (1 - Math.abs(score) * 5) * 0.2;
    reasoning = `The text appears neutral with balanced or absent emotional indicators. The sentiment score is ${result.score} which falls within the neutral range.`;
  }

  return { sentiment, confidence: Math.max(0.3, Math.min(0.98, confidence)), reasoning, timestamp: new Date() };
}

interface TextSentimentProps {
  onResult: (sentiment: string, confidence: number, reasoning: string) => void;
  resetKey: number;
}

const TextSentiment = ({ onResult, resetKey }: TextSentimentProps) => {
  const [text, setText] = useState("");
  const [result, setResult] = useState<TextSentimentResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [sentimentScores, setSentimentScores] = useState<Record<string, number>>({});

  // Reset on resetKey change
  useEffect(() => {
    setText("");
    setResult(null);
    setSentimentScores({});
  }, [resetKey]);

  const handleAnalyze = useCallback(() => {
    setIsAnalyzing(true);
    setTimeout(() => {
      const analysis = analyzeText(text);
      if (analysis) {
        setResult(analysis);
        onResult(analysis.sentiment, analysis.confidence, analysis.reasoning);

        const scores: Record<string, number> = {
          Positive: 0.3,
          Negative: 0.3,
          Neutral: 0.4,
        };
        const result2 = sentimentAnalyzer.analyze(text);
        const score = result2.comparative;
        if (score > 0.1) {
          scores.Positive = Math.max(0.1, 0.55 + score * 0.25);
          scores.Neutral = Math.max(0.1, (1 - scores.Positive) * 0.5);
          scores.Negative = 1 - scores.Positive - scores.Neutral;
        } else if (score < -0.1) {
          scores.Negative = Math.max(0.1, 0.55 + Math.abs(score) * 0.25);
          scores.Neutral = Math.max(0.1, (1 - scores.Negative) * 0.5);
          scores.Positive = 1 - scores.Negative - scores.Neutral;
        } else {
          scores.Neutral = Math.max(0.1, 0.6 + (1 - Math.abs(score) * 5) * 0.2);
          scores.Positive = Math.max(0.1, 1 - Math.abs(score) * 5) * 0.2;
          scores.Negative = Math.max(0.1, 1 - Math.abs(score) * 5) * 0.2;
        }
        const total = Object.values(scores).reduce((a, b) => a + b, 0);
        for (const k of Object.keys(scores)) scores[k] /= total;
        setSentimentScores(scores);
        toast.success("Text analysis complete");
      }
      setIsAnalyzing(false);
    }, 400);
  }, [text, onResult]);

  const sortedScores = Object.entries(sentimentScores).sort(([, a], [, b]) => b - a);

  return (
    <div className="bg-card rounded-lg border border-border p-5 flex flex-col h-full">
      <PanelHeader
        icon={<Type className="w-4 h-4" />}
        title="Text Sentiment"
        active={!!result}
        statusLabel={isAnalyzing ? "Analyzing..." : result ? "Complete" : "Waiting"}
      />

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        placeholder="Enter text to analyze sentiment..."
        className="w-full bg-background border border-border rounded-md p-3 text-sm text-foreground placeholder:text-muted-foreground resize-none mb-4 focus:outline-none focus:ring-1 focus:ring-primary font-body"
        rows={4}
      />

      <button
        onClick={handleAnalyze}
        disabled={!text.trim() || isAnalyzing}
        className="w-full py-2.5 rounded-md font-display text-xs uppercase tracking-wider font-semibold transition-all mb-4 bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 glow-primary disabled:opacity-50 disabled:cursor-not-allowed"
      >
        {isAnalyzing ? "Analyzing..." : "Analyze Sentiment"}
        <Send className="w-3.5 h-3.5 inline-block ml-2" />
      </button>

      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between bg-secondary/50 rounded-md px-3 py-2">
              <span className="text-2xl">{EMOTION_ICONS[result.sentiment]}</span>
              <div className="text-right">
                <p className="text-sm font-display font-bold text-foreground">{result.sentiment}</p>
                <p className="text-xs text-primary font-display">
                  {Math.round(result.confidence * 100)}% confidence
                </p>
              </div>
            </div>

            <div className="bg-secondary/30 rounded-md px-3 py-2">
              <p className="text-xs text-muted-foreground font-display uppercase tracking-wider mb-1">Reasoning</p>
              <p className="text-xs text-secondary-foreground leading-relaxed">{result.reasoning}</p>
            </div>

            <div className="space-y-1.5">
              {sortedScores.map(([label, val], i) => (
                <EmotionBar
                  key={label}
                  label={label}
                  value={val}
                  color={EMOTION_COLORS[label] || "hsl(215, 12%, 50%)"}
                  isTop={i === 0}
                />
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default TextSentiment;
