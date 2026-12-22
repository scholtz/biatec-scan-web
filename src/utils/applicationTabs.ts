import type { RouteRecordRaw } from "vue-router";

/** Application details tabs; each key is also the route's `:tab` URL segment. */
export const TAB_KEYS = [
  "basic-info",
  "schema-and-state",
  "boxes",
  "transactions",
  "approval-program",
  "clear-state-program",
] as const;

export type TabKey = (typeof TAB_KEYS)[number];

/** Route path for the application details page; the tab regex is built from TAB_KEYS (single source of truth). */
export const APPLICATION_ROUTE_PATH = `/application/:appId/:tab(${TAB_KEYS.join("|")})?`;

/**
 * Numeric ids under /address/ are application ids: external sites (e.g. CoinGecko)
 * link pools that way. Real addresses are 58 characters, so they never match.
 */
export const ADDRESS_APP_ID_REDIRECT: RouteRecordRaw = {
  path: "/address/:appId(\\d{1,20})",
  redirect: { name: "ApplicationDetails" },
};
