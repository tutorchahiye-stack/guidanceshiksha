"use client";
import { useState } from "react";
import "@/styles/home.css";

export type Video = { id: string; title: string; thumbnail: string };

/** Click-to-load YouTube thumbnails: the (heavy) iframe is only created after a tap. */
export function YoutubeGrid({ videos }: { videos: Video[] }) {
  const [on, setOn] = useState<string | null>(null);
  return (
    <div className="hm-yt">
      {videos.map((v) => (
        <article className="hm-v" key={v.id}>
          <div className="hm-vp" style={{ cursor: on === v.id ? "default" : "pointer" }}>
            {on === v.id ? (
              <iframe src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`} title={v.title} allow="autoplay; encrypted-media; picture-in-picture; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin" />
            ) : (
              <button type="button" onClick={() => setOn(v.id)} aria-label={`Play video: ${v.title}`} style={{ position: "absolute", inset: 0, border: 0, padding: 0, background: "none", cursor: "pointer" }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={v.thumbnail} alt="" loading="lazy" decoding="async" width={480} height={360} />
                <span className="pl" aria-hidden="true" />
              </button>
            )}
          </div>
          <h3>{v.title}</h3>
        </article>
      ))}
    </div>
  );
}
