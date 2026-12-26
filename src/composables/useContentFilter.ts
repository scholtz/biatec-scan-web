import { ref, type Ref } from "vue";
import { maskProfanity } from "../utils/profanity";

export const CONTENT_FILTER_STORAGE_KEY = "biatec-scan-content-filter";

/** On unless the user explicitly turned it off. */
function readStored(): boolean {
  try {
    return localStorage.getItem(CONTENT_FILTER_STORAGE_KEY) !== "off";
  } catch {
    // Storage can be blocked (private mode) or absent (tests): stay safe.
    return true;
  }
}

const enabled = ref(readStored());

if (typeof window !== "undefined") {
  // Another tab changed the setting (key is null on localStorage.clear()).
  window.addEventListener("storage", (event) => {
    if (event.key !== null && event.key !== CONTENT_FILTER_STORAGE_KEY) return;
    enabled.value = readStored();
  });
}

/**
 * On-chain free text as it may be displayed. Reads the reactive setting, so
 * templates and computeds update when it changes. Never use it for ids,
 * addresses, link targets or anything that is stored.
 */
export function safeText(text: string): string {
  return enabled.value ? maskProfanity(text) : text;
}

export function useContentFilter(): {
  enabled: Ref<boolean>;
  setEnabled: (next: boolean) => void;
} {
  const setEnabled = (next: boolean) => {
    enabled.value = next;
    try {
      localStorage.setItem(CONTENT_FILTER_STORAGE_KEY, next ? "on" : "off");
    } catch {
      // Persisting is best effort; the choice still applies for this session.
    }
  };
  return { enabled, setEnabled };
}
