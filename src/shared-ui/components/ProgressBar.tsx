import clsx from "clsx";

interface ProgressBarProps {
  readonly value: number;
  readonly max?: number;
  readonly label?: string;
  readonly className?: string;
}

export function ProgressBar({
  value,
  max = 100,
  label,
  className,
}: ProgressBarProps) {
  const safeMax = max > 0 ? max : 100;
  const percent = Math.max(
    0,
    Math.min(100, Math.round((value / safeMax) * 100)),
  );

  return (
    <div className={clsx("w-full space-y-1.5", className)}>
      {label ? (
        <div className="flex items-center justify-between text-xs font-medium text-[#475569]">
          <span>{label}</span>
          <span className="tabular-nums font-semibold text-[#16734f]">
            {percent}%
          </span>
        </div>
      ) : null}
      <div
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2.5 w-full overflow-hidden rounded-full bg-[#e2e8f0]"
      >
        <div
          className="h-full rounded-full bg-[#16734f] transition-all duration-300"
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
