export interface EmotionResult {
  emotion: string;
  confidence: number;
  timestamp: Date;
}

export interface AudioEmotionResult {
  emotion: string;
  confidence: number;
  transcript: string;
  timestamp: Date;
}

export interface TextSentimentResult {
  sentiment: string;
  confidence: number;
  reasoning: string;
  timestamp: Date;
}

export const EMOTION_ICONS: Record<string, string> = {
  Happy: "😊",
  Sad: "😢",
  Angry: "😠",
  Neutral: "😐",
  Surprised: "😲",
  Fearful: "😨",
  Disgusted: "🤢",
  Positive: "😊",
  Negative: "😞",
};

export const EMOTION_COLORS: Record<string, string> = {
  Happy: "hsl(48, 100%, 50%)",
  Sad: "hsl(210, 100%, 50%)",
  Angry: "hsl(0, 100%, 50%)",
  Neutral: "hsl(0, 0%, 50%)",
  Surprised: "hsl(300, 100%, 50%)",
  Fearful: "hsl(270, 100%, 50%)",
  Disgusted: "hsl(120, 100%, 25%)",
  Positive: "hsl(120, 100%, 50%)",
  Negative: "hsl(0, 100%, 50%)",
};
