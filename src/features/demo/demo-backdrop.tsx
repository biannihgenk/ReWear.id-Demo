import styles from "./demo-backdrop.module.css";

export function DemoBackdrop() {
  return (
    <div className={styles.backdrop} aria-hidden="true">
      <div className={styles.ambientTopLeft} />
      <div className={styles.ambientTopRight} />
      <div className={styles.ambientBottom} />
      <div className={styles.weaveGrid} />

      <svg className={styles.circularLoop} viewBox="0 0 360 360" fill="none">
        <circle
          cx="180"
          cy="180"
          r="134"
          stroke="currentColor"
          strokeOpacity="0.14"
          strokeWidth="1.5"
          strokeDasharray="6 8"
        />
        <path
          d="M96 92A122 122 0 1 1 78 242"
          stroke="currentColor"
          strokeOpacity="0.2"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
        <path
          d="M74 228L77 244L93 241"
          stroke="currentColor"
          strokeOpacity="0.24"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>

      <svg className={styles.ribbonLeft} viewBox="0 0 320 460" fill="none">
        <path
          d="M-20 40C84 72 152 146 132 232C112 318 28 358 -16 428"
          stroke="currentColor"
          strokeOpacity="0.16"
          strokeWidth="1.5"
          strokeDasharray="5 7"
          strokeLinecap="round"
        />
        <path
          d="M-24 12C96 50 184 134 162 240C140 346 46 392 -24 456"
          stroke="currentColor"
          strokeOpacity="0.08"
          strokeWidth="24"
          strokeLinecap="round"
        />
      </svg>

      <svg
        className={`${styles.sparkle} ${styles.sparkleOne}`}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10L12 2Z" />
      </svg>
      <svg
        className={`${styles.sparkle} ${styles.sparkleTwo}`}
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 2L14 10L22 12L14 14L12 22L10 14L2 12L10 10L12 2Z" />
      </svg>
    </div>
  );
}
