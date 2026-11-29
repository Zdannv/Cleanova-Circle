type WordmarkProps = {
  className?: string;
  /** Teks kecil di bawah wordmark, mis. "Circle" atau "Shop". */
  suffix?: string;
};

/**
 * Wordmark CLEANOVA dengan bintang kecil di atas huruf A terakhir,
 * meniru logo asli brand. Warna mengikuti `currentColor`.
 */
export default function Wordmark({ className = "", suffix }: WordmarkProps) {
  return (
    <span className={`inline-flex flex-col leading-none ${className}`}>
      <span className="wordmark relative inline-block pr-[0.1em] text-[1em]">
        CLEANOV
        <span className="relative">
          A
          <svg
            aria-hidden="true"
            viewBox="0 0 24 24"
            className="absolute -top-[0.62em] left-[0.18em] h-[0.5em] w-[0.5em]"
            fill="currentColor"
          >
            <path d="M12 0c.6 6.2 5.8 11.4 12 12-6.2.6-11.4 5.8-12 12-.6-6.2-5.8-11.4-12-12C6.2 11.4 11.4 6.2 12 0Z" />
          </svg>
        </span>
      </span>
      {suffix && (
        <span className="mt-1 font-serif text-[0.62em] italic tracking-normal opacity-70">
          {suffix}
        </span>
      )}
    </span>
  );
}
