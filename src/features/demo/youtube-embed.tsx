"use client";

import { useState } from "react";
import styles from "./video-showcase.module.css";

const THUMBNAILS = [
  "https://i.ytimg.com/vi/dsO7mU89kpg/maxresdefault.jpg",
  "https://i.ytimg.com/vi/dsO7mU89kpg/hqdefault.jpg",
  "/brand/upcycling-hero.webp",
] as const;

export function YoutubeEmbed({
  videoId,
  title,
}: {
  videoId: string;
  title: string;
}) {
  const [playing, setPlaying] = useState(false);
  const [thumbIndex, setThumbIndex] = useState(0);

  if (playing) {
    return (
      <div className={styles.playerFrame}>
        <iframe
          className={styles.iframe}
          src={`https://www.youtube.com/embed/${videoId}?autoplay=1&rel=0`}
          title={title}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          referrerPolicy="strict-origin-when-cross-origin"
          allowFullScreen
        />
      </div>
    );
  }

  return (
    <div className={styles.playerFrame}>
      <button
        type="button"
        className={styles.facadeButton}
        onClick={() => setPlaying(true)}
        aria-label={`Putar video: ${title}`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={THUMBNAILS[thumbIndex]}
          alt={`Thumbnail video ${title}`}
          className={styles.thumbnail}
          loading="lazy"
          decoding="async"
          onError={() => {
            setThumbIndex((current) =>
              current < THUMBNAILS.length - 1 ? current + 1 : current,
            );
          }}
        />
        <span className={styles.scrimBottom} aria-hidden="true" />
        <span className={styles.playButton} aria-hidden="true">
          <svg
            viewBox="0 0 68 48"
            className={styles.playSvg}
            focusable="false"
            aria-hidden="true"
          >
            <path
              className={styles.playBg}
              d="M66.52 7.74c-.78-2.93-2.49-5.41-5.42-6.19C55.79.13 34 0 34 0S12.21.13 6.9 1.55c-2.93.78-4.63 3.26-5.42 6.19C.06 13.05 0 24 0 24s.06 10.95 1.48 16.26c.78 2.93 2.49 5.41 5.42 6.19C12.21 47.87 34 48 34 48s21.79-.13 27.1-1.55c2.93-.78 4.64-3.26 5.42-6.19C67.94 34.95 68 24 68 24s-.06-10.95-1.48-16.26z"
            />
            <path d="M45 24 27 14v20" fill="#fff" />
          </svg>
        </span>
        <span className={styles.youtubeHint} aria-hidden="true">
          Tonton di YouTube
        </span>
      </button>
    </div>
  );
}
