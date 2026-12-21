interface PiscesIconProps {
  size?: number;
  className?: string;
}

export function PiscesIcon({ size = 20, className }: PiscesIconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className={className}
    >
      <path d="M5 4c3.8 3.6 3.8 12.4 0 16" />
      <path d="M19 4c-3.8 3.6-3.8 12.4 0 16" />
      <line x1="4" y1="12" x2="20" y2="12" />
    </svg>
  );
}
