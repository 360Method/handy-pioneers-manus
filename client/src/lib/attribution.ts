/**
 * First-touch campaign attribution for printed pieces.
 *
 * A postcard or flyer prints a short tagged URL, e.g.
 *   handypioneers.com/?src=mail&c=a-jan
 * On the first visit that carries a tag we store it, and every inquiry form
 * sends it along. The first tag wins: a later tagged visit does not overwrite
 * it, so the piece that brought someone in keeps the credit.
 *
 * The browser only reports raw values. The Estimator decides the label
 * (server/lib/leadAttribution.ts), so a page can never name its own channel.
 * utm_source / utm_campaign are read as fallbacks.
 */

const KEY = "hp_attr";

type Stored = { src: string; c: string; landing: string; at: string };

function clean(v: string | null): string {
  return (v ?? "").toLowerCase().trim().replace(/[^a-z0-9\-_.]/g, "").slice(0, 32);
}

/** Call once on app boot. Safe when storage is blocked. */
export function captureAttribution(): void {
  try {
    const params = new URLSearchParams(window.location.search);
    const src = clean(params.get("src") ?? params.get("utm_source"));
    if (!src) return;
    if (window.localStorage.getItem(KEY)) return; // first touch wins
    const stored: Stored = {
      src,
      c: clean(params.get("c") ?? params.get("utm_campaign")),
      landing: window.location.pathname.slice(0, 120),
      at: new Date().toISOString(),
    };
    window.localStorage.setItem(KEY, JSON.stringify(stored));
  } catch {
    /* storage unavailable: attribution is best-effort */
  }
}

/** Fields to spread into an /api/public/inquiry body. Empty when untagged. */
export function getAttribution(): { attrSource?: string; attrCampaign?: string } {
  try {
    const raw = window.localStorage.getItem(KEY);
    if (!raw) return {};
    const s = JSON.parse(raw) as Partial<Stored>;
    if (!s.src) return {};
    return { attrSource: s.src, attrCampaign: s.c || undefined };
  } catch {
    return {};
  }
}
