import { motion } from "framer-motion";
import { Volume2, Mic, MicOff } from "lucide-react";
import { useState, useCallback, useEffect, useRef } from "react";
import Sentiment from "sentiment";
import { toast } from "sonner";
import PanelHeader from "./PanelHeader";
import EmotionBar from "./EmotionBar";
import { EMOTION_COLORS, EMOTION_ICONS, type AudioEmotionResult } from "@/types/emotion";
import { AnimatePresence } from "framer-motion";

const sentimentAnalyzer = new Sentiment();

interface AudioFeatures {
  avgEnergy: number;
  avgPitch: number;
  pitchVar: number;
  avgZcr: number;
}

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function estimatePitchAutocorr(buffer: Float32Array, sampleRate: number): number {
  const size = buffer.length;
  let rms = 0;
  for (let i = 0; i < size; i++) rms += buffer[i] * buffer[i];
  rms = Math.sqrt(rms / size);
  if (rms < 0.01) return 0;

  let bestOffset = -1;
  let bestCorrelation = 0;
  const minLag = Math.floor(sampleRate / 400); // ~400Hz
  const maxLag = Math.floor(sampleRate / 70); // ~70Hz

  for (let lag = minLag; lag <= maxLag; lag++) {
    let corr = 0;
    for (let i = 0; i < size - lag; i++) {
      corr += buffer[i] * buffer[i + lag];
    }
    corr /= size - lag;
    if (corr > bestCorrelation) {
      bestCorrelation = corr;
      bestOffset = lag;
    }
  }

  if (bestOffset <= 0 || bestCorrelation < 0.02) return 0;
  return sampleRate / bestOffset;
}

function analyzeAudioEmotion(features: AudioFeatures, transcript: string): AudioEmotionResult {
  const { avgEnergy, avgPitch, pitchVar, avgZcr } = features;
  const cleanTranscript = transcript.trim();
  const sentimentScore = cleanTranscript ? sentimentAnalyzer.analyze(cleanTranscript).comparative : 0;

  let emotion: string = "Neutral";
  let confidence = 0.55;

  const highEnergy = avgEnergy > 0.12;
  const medEnergy = avgEnergy > 0.06;
  const highPitch = avgPitch > 220;
  const lowPitch = avgPitch > 0 && avgPitch < 160;
  const highToneRoughness = avgZcr > 0.12;
  const expressivePitch = pitchVar > 45;

  // If speech text exists, sentiment from transcript should drive the label first.
  if (cleanTranscript.length > 0) {
    if (sentimentScore >= 0.18) {
      emotion = "Happy";
      confidence = 0.62 + clamp(sentimentScore * 0.28 + avgEnergy * 0.25, 0, 0.28);
    } else if (sentimentScore <= -0.22) {
      emotion = highEnergy || highToneRoughness ? "Angry" : "Sad";
      confidence = 0.62 + clamp(Math.abs(sentimentScore) * 0.28 + avgZcr * 0.2, 0, 0.28);
    } else {
      emotion = "Neutral";
      confidence = 0.56 + clamp(avgEnergy * 0.18 + Math.abs(sentimentScore) * 0.08, 0, 0.18);
    }

    return {
      emotion,
      confidence: clamp(confidence, 0.35, 0.95),
      transcript,
      timestamp: new Date(),
    };
  }

  if (highEnergy && highToneRoughness) {
    emotion = sentimentScore > 0.2 ? "Happy" : "Angry";
    confidence = 0.62 + clamp(avgEnergy * 1.2 + avgZcr * 0.8, 0, 0.28);
  } else if (medEnergy && highPitch && expressivePitch) {
    emotion = sentimentScore < -0.05 ? "Angry" : "Happy";
    confidence = 0.6 + clamp((avgPitch - 180) / 300 + pitchVar / 250, 0, 0.28);
  } else if (lowPitch && avgEnergy < 0.07) {
    emotion = "Sad";
    confidence = 0.6 + clamp((160 - avgPitch) / 250 + (0.08 - avgEnergy) * 2, 0, 0.25);
  } else {
    emotion = sentimentScore > 0.25 ? "Happy" : sentimentScore < -0.25 ? "Sad" : "Neutral";
    confidence = 0.55 + clamp(Math.abs(sentimentScore) * 0.2 + avgEnergy * 0.5, 0, 0.22);
  }

  return {
    emotion,
    confidence: clamp(confidence, 0.35, 0.95),
    transcript,
    timestamp: new Date(),
  };
}

interface AudioEmotionProps {
  onResult: (emotion: string, confidence: number, transcript?: string) => void;
  resetKey: number;
}

const AudioEmotion = ({ onResult, resetKey }: AudioEmotionProps) => {
  const [isRecording, setIsRecording] = useState(false);
  const [transcript, setTranscript] = useState("");
  const [result, setResult] = useState<AudioEmotionResult | null>(null);
  const [emotionScores, setEmotionScores] = useState<Record<string, number>>({
    Happy: 0,
    Sad: 0,
    Angry: 0,
    Neutral: 0.5,
  });
  const recognitionRef = useRef<any>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const rafRef = useRef<number | null>(null);
  const energySamplesRef = useRef<number[]>([]);
  const pitchSamplesRef = useRef<number[]>([]);
  const zcrSamplesRef = useRef<number[]>([]);
  const maxEnergyRef = useRef(0);
  const transcriptBufferRef = useRef("");
  const interimTranscriptRef = useRef("");
  const noSpeechErrorRef = useRef(false);
  const isRecordingRef = useRef(false);
  const onEndRestartCountRef = useRef(0);

  useEffect(() => {
    isRecordingRef.current = isRecording;
  }, [isRecording]);

  const cleanupAudio = useCallback(async () => {
    if (rafRef.current !== null) {
      cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioCtxRef.current) {
      try {
        await audioCtxRef.current.close();
      } catch {
        // Ignore close failures for already-closed contexts.
      }
      audioCtxRef.current = null;
    }
    analyserRef.current = null;
  }, []);

  useEffect(() => {
    void cleanupAudio();
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if already stopped.
      }
      recognitionRef.current = null;
    }
    setTranscript("");
    setResult(null);
    setEmotionScores({ Happy: 0, Sad: 0, Angry: 0, Neutral: 0.5 });
    setIsRecording(false);
    transcriptBufferRef.current = "";
    interimTranscriptRef.current = "";
    noSpeechErrorRef.current = false;
    onEndRestartCountRef.current = 0;
    maxEnergyRef.current = 0;
    energySamplesRef.current = [];
    pitchSamplesRef.current = [];
    zcrSamplesRef.current = [];
  }, [resetKey, cleanupAudio]);

  useEffect(() => {
    return () => {
      void cleanupAudio();
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {
          // Ignore if already stopped.
        }
      }
    };
  }, [cleanupAudio]);

  const startRecording = useCallback(async () => {
    const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SpeechRecognition) {
      toast.error("Speech Recognition not supported in this browser");
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      toast.error("Microphone access is not supported in this browser.");
      return;
    }

    transcriptBufferRef.current = "";
    interimTranscriptRef.current = "";
    energySamplesRef.current = [];
    pitchSamplesRef.current = [];
    zcrSamplesRef.current = [];
    noSpeechErrorRef.current = false;
    onEndRestartCountRef.current = 0;
    maxEnergyRef.current = 0;
    setTranscript("");

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });
    } catch {
      toast.error("Microphone permission denied or unavailable.");
      return;
    }

    const audioCtx = new AudioContext();
    const source = audioCtx.createMediaStreamSource(stream);
    const analyser = audioCtx.createAnalyser();
    analyser.fftSize = 2048;
    analyser.smoothingTimeConstant = 0.75;
    source.connect(analyser);

    streamRef.current = stream;
    audioCtxRef.current = audioCtx;
    analyserRef.current = analyser;

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = navigator.language || "en-US";
    recognition.maxAlternatives = 1;

    recognition.onresult = (event: any) => {
      noSpeechErrorRef.current = false;
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          transcriptBufferRef.current = `${transcriptBufferRef.current} ${t}`;
        } else {
          interim += t;
        }
      }
      interimTranscriptRef.current = interim;
      const liveTranscript = `${transcriptBufferRef.current} ${interim}`.trim();
      setTranscript(liveTranscript);
    };

    recognition.onerror = (event: any) => {
      if (event.error === "no-speech") {
        noSpeechErrorRef.current = true;
        return;
      }
      if (event.error === "not-allowed" || event.error === "service-not-allowed") {
        toast.error("Microphone permission blocked for speech recognition.");
      } else if (event.error === "audio-capture") {
        toast.error("No microphone input found.");
      } else if (event.error === "network") {
        toast.error("Speech recognition network error. Please check connection.");
      } else {
        toast.error(`Recognition error: ${event.error}`);
      }
      setIsRecording(false);
      void cleanupAudio();
    };

    recognition.onend = () => {
      const finalTranscript = (transcriptBufferRef.current.trim() || interimTranscriptRef.current.trim());
      const transcriptForAnalysis = finalTranscript || "Transcript unavailable";

      if (isRecordingRef.current && finalTranscript.length === 0 && onEndRestartCountRef.current < 2) {
        onEndRestartCountRef.current += 1;
        try {
          recognition.start();
          return;
        } catch {
          // Ignore and continue with graceful finalization.
        }
      }

      const energy = energySamplesRef.current;
      const pitch = pitchSamplesRef.current;
      const zcr = zcrSamplesRef.current;

      const avgEnergy = energy.length ? energy.reduce((a, b) => a + b, 0) / energy.length : 0;
      const pitchValues = pitch.filter((p) => p > 0);
      const avgPitch = pitchValues.length ? pitchValues.reduce((a, b) => a + b, 0) / pitchValues.length : 0;
      const pitchVar = pitchValues.length
        ? Math.sqrt(
            pitchValues.reduce((sum, p) => sum + (p - avgPitch) ** 2, 0) / pitchValues.length
          )
        : 0;
      const avgZcr = zcr.length ? zcr.reduce((a, b) => a + b, 0) / zcr.length : 0;

      const hasVoiceActivity =
        finalTranscript.length > 0 ||
        avgEnergy > 0.008 ||
        maxEnergyRef.current > 0.015 ||
        avgZcr > 0.02 ||
        pitchValues.length > 0;

      if (!hasVoiceActivity) {
        if (noSpeechErrorRef.current) {
          toast.info("No speech detected. Try speaking louder and closer to the mic.");
        }
        setIsRecording(false);
        recognitionRef.current = null;
        void cleanupAudio();
        return;
      }

      const analysis = analyzeAudioEmotion(
        { avgEnergy, avgPitch, pitchVar, avgZcr },
        finalTranscript
      );

      const normalizedAnalysis: AudioEmotionResult = {
        ...analysis,
        transcript: finalTranscript || "Speech detected (transcript unavailable)",
      };

      setResult(normalizedAnalysis);
      onResult(normalizedAnalysis.emotion, normalizedAnalysis.confidence, normalizedAnalysis.transcript || undefined);

      const sentimentScore = finalTranscript ? sentimentAnalyzer.analyze(finalTranscript).comparative : 0;
      const scores: Record<string, number> = { Happy: 0.25, Sad: 0.25, Angry: 0.25, Neutral: 0.25 };
      scores[normalizedAnalysis.emotion] = 0.7;
      if (finalTranscript) {
        scores.Happy += clamp(sentimentScore * 0.35, 0, 0.35);
        scores.Sad += clamp(-sentimentScore * 0.25, 0, 0.25);
        scores.Angry += clamp(-sentimentScore * 0.2, 0, 0.2);
      }
      scores.Neutral += clamp(0.2 - avgEnergy, 0, 0.2);
      scores.Angry += clamp(avgZcr - 0.08, 0, 0.25);
      scores.Happy += clamp((avgPitch - 180) / 300, 0, 0.25);
      scores.Sad += clamp((170 - avgPitch) / 280, 0, 0.25);
      const total = Object.values(scores).reduce((a, b) => a + b, 0);
      for (const k of Object.keys(scores)) scores[k] = scores[k] / total;
      setEmotionScores(scores);

      toast.success("Audio analysis complete");

      setIsRecording(false);
      recognitionRef.current = null;
      void cleanupAudio();
    };

    const timeData = new Float32Array(analyser.fftSize);
    const analyzeLoop = () => {
      if (!analyserRef.current || !audioCtxRef.current) return;
      analyserRef.current.getFloatTimeDomainData(timeData);

      let sumSq = 0;
      let zeroCrossings = 0;
      for (let i = 0; i < timeData.length; i++) {
        const v = timeData[i];
        sumSq += v * v;
        if (i > 0 && ((timeData[i - 1] >= 0 && v < 0) || (timeData[i - 1] < 0 && v >= 0))) {
          zeroCrossings++;
        }
      }
      const rms = Math.sqrt(sumSq / timeData.length);
      const zcr = zeroCrossings / timeData.length;
      const pitchHz = estimatePitchAutocorr(timeData, audioCtxRef.current.sampleRate);

      energySamplesRef.current.push(rms);
      if (rms > maxEnergyRef.current) {
        maxEnergyRef.current = rms;
      }
      zcrSamplesRef.current.push(zcr);
      pitchSamplesRef.current.push(pitchHz);

      if (energySamplesRef.current.length > 240) {
        energySamplesRef.current.shift();
        zcrSamplesRef.current.shift();
        pitchSamplesRef.current.shift();
      }

      rafRef.current = requestAnimationFrame(analyzeLoop);
    };

    rafRef.current = requestAnimationFrame(analyzeLoop);

    recognitionRef.current = recognition;
    setIsRecording(true);
    isRecordingRef.current = true;
    toast.success("Recording started");
    try {
      recognition.start();
    } catch {
      setIsRecording(false);
      void cleanupAudio();
      toast.error("Could not start voice recognition. Please try again.");
    }
  }, [cleanupAudio, onResult]);

  const stopRecording = useCallback(async () => {
    isRecordingRef.current = false;
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore if stop is called after automatic end.
      }
    } else {
      await cleanupAudio();
    }
    setIsRecording(false);
  }, [cleanupAudio]);

  const sortedEmotions = Object.entries(emotionScores).sort(([, a], [, b]) => b - a);

  return (
    <div className="bg-card rounded-lg border border-border p-5 flex flex-col h-full">
      <PanelHeader
        icon={<Volume2 className="w-4 h-4" />}
        title="Audio Emotion"
        active={isRecording}
        statusLabel={isRecording ? "Recording" : "Idle"}
      />

      {/* Waveform placeholder */}
      <div className="relative bg-background rounded-md overflow-hidden mb-4 h-24 flex items-center justify-center">
        {isRecording ? (
          <div className="flex items-center gap-1">
            {Array.from({ length: 20 }).map((_, i) => (
              <motion.div
                key={i}
                className="w-1 bg-primary rounded-full"
                animate={{ height: [8, 24 + Math.random() * 24, 8] }}
                transition={{
                  duration: 0.6 + Math.random() * 0.4,
                  repeat: Infinity,
                  repeatType: "reverse",
                  delay: i * 0.05,
                }}
              />
            ))}
          </div>
        ) : (
          <MicOff className="w-6 h-6 text-muted-foreground" />
        )}
      </div>

      {/* Controls */}
      <button
        onClick={isRecording ? stopRecording : startRecording}
        className={`w-full py-2.5 rounded-md font-display text-xs uppercase tracking-wider font-semibold transition-all mb-4 ${
          isRecording
            ? "bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30"
            : "bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 glow-primary"
        }`}
      >
        {isRecording ? "Stop Recording" : "Start Recording"}
        <Mic className="w-3.5 h-3.5 inline-block ml-2" />
      </button>

      {/* Transcript */}
      {transcript && (
        <div className="bg-secondary/50 rounded-md px-3 py-2 mb-4">
          <p className="text-xs text-muted-foreground font-display uppercase tracking-wider mb-1">Transcript</p>
          <p className="text-sm text-foreground">{transcript}</p>
        </div>
      )}

      {/* Results */}
      <AnimatePresence>
        {result && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between bg-secondary/50 rounded-md px-3 py-2">
              <span className="text-2xl">{EMOTION_ICONS[result.emotion]}</span>
              <div className="text-right">
                <p className="text-sm font-display font-bold text-foreground">{result.emotion}</p>
                <p className="text-xs text-primary font-display">
                  {Math.round(result.confidence * 100)}% confidence
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              {sortedEmotions.map(([label, val], i) => (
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

export default AudioEmotion;
