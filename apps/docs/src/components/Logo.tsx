export function Logo() {
  return (
    <span className="flex items-center gap-2.5 font-semibold tracking-tight">
      <span className="relative grid size-8 place-items-center rounded-[10px] bg-gradient-to-br from-accent to-accent-2 text-white shadow-[0_6px_20px_-6px_var(--accent)]">
        <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
          <path d="M12 3.5 5.5 7v7.5L12 18l6.5-3.5V7L12 3.5Z" />
          <path d="M5.5 7 12 10.5 18.5 7M12 10.5V18" />
          <path d="M3 18.5c2 1.3 5.3 2 9 2s7-.7 9-2" strokeLinecap="round" opacity="0.7" />
        </svg>
      </span>
      <span className="text-[15px]">Turntable</span>
    </span>
  );
}
