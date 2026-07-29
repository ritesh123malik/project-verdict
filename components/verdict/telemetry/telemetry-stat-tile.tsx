interface TelemetryStatTileProps {
  label: string;
  value: string;
  sub?: string;
  accent?: boolean;
}

export function TelemetryStatTile({ label, value, sub, accent = false }: TelemetryStatTileProps) {
  return (
    <div className="bg-canvas border border-hairline p-lg flex flex-col gap-xs select-none">
      <div className="text-caption-sm font-ui text-mute uppercase tracking-widest">{label}</div>
      <div
        className={`text-[40px] font-heading leading-none tracking-tight ${accent ? "text-success" : "text-ink"}`}
      >
        {value}
      </div>
      {sub && <div className="text-caption-sm font-body text-mute">{sub}</div>}
    </div>
  );
}
