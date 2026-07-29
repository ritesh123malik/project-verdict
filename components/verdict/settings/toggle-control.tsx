"use client";

interface ToggleControlProps {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
}

export function ToggleControl({
  id,
  label,
  checked,
  onChange,
  disabled = false,
}: ToggleControlProps) {
  const handleClick = () => {
    if (!disabled) {
      onChange(!checked);
    }
  };

  return (
    <button
      id={id}
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={handleClick}
      className={`h-[36px] py-[6px] px-[16px] rounded-full font-ui text-caption-md transition-colors select-none focus:outline-none focus:ring-1 focus:ring-ink flex items-center gap-xs border ${
        checked
          ? "bg-ink text-on-primary border-ink font-medium"
          : "bg-canvas text-mute border-hairline hover:text-ink"
      } ${disabled ? "opacity-50 cursor-not-allowed" : "cursor-pointer"}`}
    >
      <span
        className={`w-[8px] h-[8px] rounded-full ${checked ? "bg-on-primary" : "bg-hairline"}`}
      />
      <span>
        {label}: {checked ? "ON" : "OFF"}
      </span>
    </button>
  );
}
