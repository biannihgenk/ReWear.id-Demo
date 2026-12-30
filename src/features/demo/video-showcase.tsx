import { ArrowUpRightIcon } from "@phosphor-icons/react/dist/ssr/ArrowUpRight";
import { PlayCircleIcon } from "@phosphor-icons/react/dist/ssr/PlayCircle";
import { YoutubeEmbed } from "./youtube-embed";
import styles from "./video-showcase.module.css";

const DEMO_VIDEO_ID = "dsO7mU89kpg";
const DEMO_VIDEO_URL = `https://youtu.be/${DEMO_VIDEO_ID}`;
const DEMO_VIDEO_TITLE =
  "ReWear.id : Transforming Old Clothes into New Stories | AI-Powered Circular Fashion Platform";

export function VideoShowcase() {
  return (
    <section className={styles.showcase} aria-labelledby="video-showcase-title">
      <div className={styles.stageBackdrop} aria-hidden="true">
        <div className={styles.ambientGlow} />
        <svg
          className={`${styles.organicWing} ${styles.organicWingLeft}`}
          viewBox="0 0 260 520"
          fill="none"
        >
          <path
            d="M0 16C74 42 138 92 152 156C166 220 96 248 104 316C112 384 188 416 232 470C160 512 72 520 0 504V16Z"
            fill="currentColor"
            fillOpacity="0.11"
          />
          <path
            d="M12 64C76 92 118 134 126 184C135 236 74 268 82 326C90 384 152 414 190 462"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.5"
            strokeDasharray="5 7"
            strokeLinecap="round"
          />
        </svg>
        <svg
          className={`${styles.organicWing} ${styles.organicWingRight}`}
          viewBox="0 0 260 520"
          fill="none"
        >
          <path
            d="M260 16C186 42 122 92 108 156C94 220 164 248 156 316C148 384 72 416 28 470C100 512 188 520 260 504V16Z"
            fill="currentColor"
            fillOpacity="0.11"
          />
          <path
            d="M248 64C184 92 142 134 134 184C125 236 186 268 178 326C170 384 108 414 70 462"
            stroke="currentColor"
            strokeOpacity="0.24"
            strokeWidth="1.5"
            strokeDasharray="5 7"
            strokeLinecap="round"
          />
        </svg>
      </div>

      <div className={styles.header}>
        <span className={styles.eyebrow}>
          <PlayCircleIcon size={17} weight="fill" aria-hidden />
          Video Pengenalan
        </span>
        <h2 id="video-showcase-title" className={styles.heading}>
          See How ReWear.id Works
        </h2>
        <p className={styles.description}>
          Lihat bagaimana pakaian lama dianalisis AI, dirancang ulang, dan
          ditransformasikan bersama penjahit lokal dalam ekosistem ReWear.id.
        </p>
      </div>

      <div className={styles.playerWrap}>
        <div className={styles.playerAura} aria-hidden="true" />
        <YoutubeEmbed videoId={DEMO_VIDEO_ID} title={DEMO_VIDEO_TITLE} />
      </div>

      <div className={styles.dividerRow} aria-hidden="true">
        <SparkleMark className={styles.sparkleGold} />
        <SparkleMark className={styles.sparkleTeal} />
        <span className={styles.stitchLine} />
        <SparkleMark className={styles.sparkleTeal} />
        <SparkleMark className={styles.sparkleGold} />
      </div>

      <div className={styles.footerMeta}>
        <p className="text-caption text-muted">
          Alur lengkap Buyer, Studio AI &amp; Fashion Maker dalam satu platform
          sirkular.
        </p>
        <a
          href={DEMO_VIDEO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className={styles.externalLink}
        >
          Buka di YouTube
          <ArrowUpRightIcon size={16} aria-hidden />
        </a>
      </div>
    </section>
  );
}

function SparkleMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className={className}
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M12 1.5L14.3 9.7L22.5 12L14.3 14.3L12 22.5L9.7 14.3L1.5 12L9.7 9.7L12 1.5Z" />
    </svg>
  );
}
