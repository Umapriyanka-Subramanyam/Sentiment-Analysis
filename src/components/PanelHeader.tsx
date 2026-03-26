import { ReactNode } from "react";
import StatusIndicator from "./StatusIndicator";

interface PanelHeaderProps {
  icon: ReactNode;
  title: string;
  active: boolean;
  statusLabel: string;
}

const PanelHeader = ({ icon, title, active, statusLabel }: PanelHeaderProps) => (
  <div className="flex items-center justify-between mb-4">
    <div className="flex items-center gap-3">
      <div className="text-primary">{icon}</div>
      <h2 className="text-sm font-display font-semibold uppercase tracking-wider text-foreground">
        {title}
      </h2>
    </div>
    <StatusIndicator active={active} label={statusLabel} />
  </div>
);

export default PanelHeader;
