"use client";

import { useEffect, useRef, useState } from "react";

// A circular photo with a friendly emoji fallback for when the image asset
// hasn't been added to /public yet (or fails to load). We use a plain <img>
// (not next/image) so the onError fallback is trivial and no image config is
// needed for a single small avatar.
export function HeroPhoto({
  src,
  alt,
  fallbackEmoji,
}: {
  src: string;
  alt: string;
  fallbackEmoji: string;
}) {
  const [failed, setFailed] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const imgRef = useRef<HTMLImageElement>(null);

  // If the image was already cached, it can finish loading before React attaches
  // onLoad (so the event never fires). Reconcile from the DOM on mount.
  useEffect(() => {
    const img = imgRef.current;
    if (!img || !img.complete) return;
    if (img.naturalWidth > 0) setLoaded(true);
    else setFailed(true);
  }, []);

  return (
    <div className="relative mx-auto h-40 w-40 overflow-hidden rounded-full bg-baby-200 shadow-md ring-4 ring-baby-300">
      <div className="flex h-full w-full items-center justify-center text-6xl">{fallbackEmoji}</div>
      {!failed && (
        // Kept at opacity-0 until it successfully loads, so a missing/broken
        // asset never flashes its alt text over the emoji fallback.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={imgRef}
          src={src}
          alt={alt}
          width={160}
          height={160}
          fetchPriority="high"
          decoding="async"
          onLoad={() => setLoaded(true)}
          onError={() => setFailed(true)}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-300 ${
            loaded ? "opacity-100" : "opacity-0"
          }`}
        />
      )}
    </div>
  );
}
