import { cn } from "@/lib/utils";

interface StatusIndicatorProps {
  active: boolean;
  label: string;
}

const StatusIndicator = ({ active, label }: StatusIndicatorProps) => (
  <div className="flex items-center gap-2">
    <div className={cn(
      "w-2 h-2 rounded-full",
      active ? "bg-success animate-pulse-glow" : "bg-muted-foreground"
    )} />
    <span className="text-xs font-display text-muted-foreground uppercase tracking-wider">
      {label}
    </span>
  </div>
);

export default StatusIndicator;
