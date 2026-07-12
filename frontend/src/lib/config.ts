const raw = Number(process.env.NEXT_PUBLIC_POLL_INTERVAL_MS);
export const POLL_INTERVAL_MS = isFinite(raw) && raw > 0 ? raw : 15000;
