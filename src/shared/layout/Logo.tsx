/** Логотип FORME: знак-монограмма и wordmark. Векторный, без растровых файлов. */
export function Logo({ className = '' }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 text-ink ${className}`}>
      <img src={`${import.meta.env.BASE_URL}assets/logo/forme-mark-v2.svg`} alt="" width={30} height={30} className="shrink-0" />
      <span className="font-display text-[1.125rem] font-semibold leading-none tracking-[0.22em] sm:text-xl">FORME</span>
    </span>
  );
}

