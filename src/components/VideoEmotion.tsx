import { useEffect, useRef, useState, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import * as faceapi from "face-api.js";
import { Video, Camera, CameraOff } from "lucide-react";
import { toast } from "sonner";
import PanelHeader from "./PanelHeader";
import EmotionBar from "./EmotionBar";
import { EMOTION_COLORS, EMOTION_ICONS } from "@/types/emotion";

const MODEL_URLS = [
  "https://cdn.jsdelivr.net/npm/@vladmandic/face-api@1.7.12/model/",
  "https://justadudewhohacks.github.io/face-api.js/models",
];

const EXPRESSION_MAP: Record<string, string> = {
  happy: "Happy",
  sad: "Sad",
  angry: "Angry",
  neutral: "Neutral",
  surprised: "Surprised",
  fearful: "Fearful",
  disgusted: "Disgusted",
};

interface VideoEmotionProps {
  onResult: (emotion: string, confidence: number) => void;
  resetKey: number;
}

const VideoEmotion = ({ onResult, resetKey }: VideoEmotionProps) => {
  const MIN_ANALYSIS_MS = 30000;
  const [isActive, setIsActive] = useState(false);
  const [modelsLoaded, setModelsLoaded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [topEmotion, setTopEmotion] = useState<string | null>(null);
  const [confidence, setConfidence] = useState(0);
  const [allEmotions, setAllEmotions] = useState<Record<string, number>>({});
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const intervalRef = useRef<NodeJS.Timeout | null>(null);
  const sessionStartRef = useRef<number | null>(null);
  const detectorOptionsRef = useRef(new faceapi.TinyFaceDetectorOptions({ inputSize: 320, scoreThreshold: 0.45 }));

  // Load face-api models
  useEffect(() => {
    setLoading(true);
    const loadModels = async () => {
      let loaded = false;
      for (const url of MODEL_URLS) {
        try {
          await Promise.all([
            faceapi.nets.tinyFaceDetector.loadFromUri(url),
            faceapi.nets.faceExpressionNet.loadFromUri(url),
          ]);
          loaded = true;
          break;
        } catch {
          // Try next model host.
        }
      }
      if (loaded) {
        setModelsLoaded(true);
      } else {
        console.error("Failed to load face-api models from all configured URLs");
        toast.error("Failed to load face detection models. Check your connection.");
      }
      setLoading(false);
    };
    loadModels();
  }, []);

  // Reset on resetKey change
  useEffect(() => {
    if (isActive) stopCamera();
    setTopEmotion(null);
    setConfidence(0);
    setAllEmotions({});
  }, [resetKey]);

  const startCamera = useCallback(async () => {
    if (!modelsLoaded) return;
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
      });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        sessionStartRef.current = Date.now();
        setIsActive(true);
        toast.success("Camera started successfully");
      }
    } catch (err: any) {
      console.error("Camera access denied:", err);
      if (err.name === "NotFoundError") {
        toast.error("No camera found. Please connect a webcam.");
      } else if (err.name === "NotAllowedError") {
        toast.error("Camera permission denied. Please allow access.");
      } else {
        toast.error("Could not access camera: " + err.message);
      }
    }
  }, [modelsLoaded]);

  const stopCamera = useCallback((preserveAnalysis = false) => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach((t) => t.stop());
      videoRef.current.srcObject = null;
    }
    if (intervalRef.current) clearInterval(intervalRef.current);
    setIsActive(false);
    sessionStartRef.current = null;
    if (!preserveAnalysis) {
      setTopEmotion(null);
      setAllEmotions({});
    }
  }, []);

  // Detection loop
  useEffect(() => {
    if (!isActive || !modelsLoaded) return;

    const detect = async () => {
      if (!videoRef.current || videoRef.current.readyState < 2) return;
      try {
        const detection = await faceapi
          .detectSingleFace(videoRef.current, detectorOptionsRef.current)
          .withFaceExpressions();

        if (!detection) return;

        const expressions = detection.expressions;
        const max = Object.entries(expressions).reduce(([lbl, val], [lbl2, val2]) =>
          val2 > val ? [lbl2, val2] : [lbl, val]
        );

        const maxKey = EXPRESSION_MAP[max[0]] || "Neutral";
        const maxVal = max[1];

        setTopEmotion(maxKey);
        setConfidence(maxVal);
        setAllEmotions(
          Object.entries(expressions).reduce(
            (acc, [key, val]) => ({
              ...acc,
              [EXPRESSION_MAP[key] || "Unknown"]: val,
            }),
            {}
          )
        );
        onResult(maxKey, maxVal);

        // Auto-freeze only after a minimum capture window.
        if (sessionStartRef.current && Date.now() - sessionStartRef.current >= MIN_ANALYSIS_MS) {
          stopCamera(true);
          toast.success("Video analysis complete");
        }

        // Draw on canvas
        if (canvasRef.current && videoRef.current) {
          canvasRef.current.width = videoRef.current.videoWidth || 640;
          canvasRef.current.height = videoRef.current.videoHeight || 480;
          const ctx = canvasRef.current.getContext("2d");
          if (ctx) {
            ctx.clearRect(0, 0, canvasRef.current.width, canvasRef.current.height);
            const box = detection.detection.box;
            ctx.strokeStyle = EMOTION_COLORS[maxKey] || "hsl(174, 72%, 50%)";
            ctx.lineWidth = 2;
            ctx.strokeRect(box.x, box.y, box.width, box.height);
            ctx.fillStyle = EMOTION_COLORS[maxKey] || "hsl(174, 72%, 50%)";
            ctx.font = "14px JetBrains Mono";
            ctx.fillText(
              `${EMOTION_ICONS[maxKey] || ""} ${maxKey} ${Math.round(maxVal * 100)}%`,
              box.x,
              box.y - 8
            );
          }
        }
      } catch (err) {
        console.error("Face detection error:", err);
      }
    };

    intervalRef.current = setInterval(detect, 300);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [isActive, modelsLoaded, onResult, stopCamera]);

  const sortedEmotions = Object.entries(allEmotions).sort(([, a], [, b]) => b - a);

  return (
    <div className="bg-card rounded-lg border border-border p-5 flex flex-col h-full">
      <PanelHeader
        icon={<Video className="w-4 h-4" />}
        title="Video Emotion"
        active={isActive}
        statusLabel={loading ? "Loading models..." : isActive ? "Live" : topEmotion ? "Analyzed" : "Offline"}
      />

      {/* Video feed */}
      <div className="relative bg-background rounded-md overflow-hidden mb-4 aspect-video">
        <video
          ref={videoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
          style={{ transform: "scaleX(-1)" }}
        />
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          style={{ transform: "scaleX(-1)" }}
        />
        {!isActive && !topEmotion && (
          <div className="absolute inset-0 flex items-center justify-center">
            <CameraOff className="w-8 h-8 text-muted-foreground" />
          </div>
        )}
        {isActive && <div className="absolute inset-0 scanline pointer-events-none" />}
      </div>

      {/* Controls */}
      <button
        onClick={isActive ? stopCamera : startCamera}
        disabled={loading}
        className={`w-full py-2.5 rounded-md font-display text-xs uppercase tracking-wider font-semibold transition-all mb-4 ${
          isActive
            ? "bg-destructive/20 text-destructive border border-destructive/30 hover:bg-destructive/30"
            : "bg-primary/20 text-primary border border-primary/30 hover:bg-primary/30 glow-primary"
        } disabled:opacity-50`}
      >
        {loading ? "Loading Models..." : isActive ? "Stop Camera" : "Start Camera"}
        <Camera className="w-3.5 h-3.5 inline-block ml-2" />
      </button>

      {/* Results */}
      <AnimatePresence>
        {topEmotion && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="space-y-3"
          >
            <div className="flex items-center justify-between bg-secondary/50 rounded-md px-3 py-2">
              <span className="text-2xl">{EMOTION_ICONS[topEmotion]}</span>
              <div className="text-right">
                <p className="text-sm font-display font-bold text-foreground">{topEmotion}</p>
                <p className="text-xs text-primary font-display">{Math.round(confidence * 100)}% confidence</p>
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

export default VideoEmotion;
