interface EmotionBarProps {
  label: string;
  value: number;
  color: string;
  isTop?: boolean;
}

const EmotionBar = ({ label, value, color, isTop }: EmotionBarProps) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between">
      <span className="text-xs font-display text-muted-foreground uppercase tracking-wider">
        {label}
      </span>
      <span className="text-xs font-display text-primary font-semibold">
        {Math.round(value * 100)}%
      </span>
    </div>
    <div className="w-full h-2 bg-secondary/50 rounded-full overflow-hidden">
      <div
        className={`h-full rounded-full transition-all ${isTop ? 'animate-pulse' : ''}`}
        style={{
          width: `${Math.max(5, value * 100)}%`,
          backgroundColor: color,
        }}
      />
    </div>
  </div>
);

export default EmotionBar;
