/**
 * Live Google rating for the reviews badges.
 *
 * The estimator backend reads rating + review count from Google (Places API,
 * cached six hours) at /api/public/google-rating. One fetch per page load,
 * shared by every badge. Until it answers, or if it answers { live: false },
 * the badges show GOOGLE_RATING_FALLBACK.
 */
import { useEffect, useState } from "react";
import { getApiBase } from "./api";
import { GOOGLE_RATING_FALLBACK } from "./brand";

export interface Rating {
  rating: number;
  count: number;
}

const FALLBACK: Rating = { ...GOOGLE_RATING_FALLBACK };
let current: Rating = FALLBACK;
let request: Promise<Rating> | null = null;

function load(): Promise<Rating> {
  if (!request) {
    request = fetch(`${getApiBase()}/api/public/google-rating`)
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (
          d?.live &&
          typeof d.rating === "number" && d.rating >= 1 && d.rating <= 5 &&
          Number.isInteger(d.count) && d.count >= FALLBACK.count
        ) {
          current = { rating: d.rating, count: d.count };
        }
        return current;
      })
      .catch(() => current);
  }
  return request;
}

export function useGoogleRating(): Rating {
  const [r, setR] = useState<Rating>(current);
  useEffect(() => {
    let alive = true;
    load().then((v) => alive && setR(v));
    return () => {
      alive = false;
    };
  }, []);
  return r;
}

/** "4.9★ · 36 Reviews" */
export function ratingBadgeLabel(r: Rating): string {
  return `${r.rating.toFixed(1)}★ · ${r.count} Reviews`;
}

/** "4.9 · 36 Reviews" */
export function ratingLine(r: Rating): string {
  return `${r.rating.toFixed(1)} · ${r.count} Reviews`;
}
