const LOG_PREFIX = "[CI Log Lens]";

export interface NavigationCallbacks {
  onNavigate: (url: string) => void;
  onDomChange: () => void;
}

/**
 * Observes SPA navigation (GitHub uses Turbo/Hotwire) and DOM mutations.
 *
 * Listens for:
 * 1. `turbo:load` — fires after Turbo completes navigation
 * 2. `popstate` — fires on browser back/forward
 * 3. MutationObserver — watches for DOM changes (jobs completing, etc.)
 *
 * Returns a cleanup function that removes all listeners.
 */
export function observeNavigation(callbacks: NavigationCallbacks): () => void {
  let currentUrl = window.location.href;
  let mutationObserver: MutationObserver | null = null;
  let mutationTimeout: ReturnType<typeof setTimeout> | null = null;

  const MUTATION_DEBOUNCE_MS = 1500;

  function checkUrlChange() {
    const newUrl = window.location.href;
    if (newUrl !== currentUrl) {
      console.log(
        `${LOG_PREFIX} Navigation detected: ${currentUrl} -> ${newUrl}`,
      );
      currentUrl = newUrl;
      callbacks.onNavigate(newUrl);
      setupMutationObserver();
    }
  }

  function handleTurboLoad() {
    console.log(`${LOG_PREFIX} turbo:load event fired`);
    checkUrlChange();
  }

  function handlePopState() {
    console.log(`${LOG_PREFIX} popstate event fired`);
    checkUrlChange();
  }

  function setupMutationObserver() {
    if (mutationObserver) {
      mutationObserver.disconnect();
    }

    mutationObserver = new MutationObserver(() => {
      if (mutationTimeout) clearTimeout(mutationTimeout);
      mutationTimeout = setTimeout(() => {
        console.log(`${LOG_PREFIX} DOM mutation detected (debounced)`);
        callbacks.onDomChange();
      }, MUTATION_DEBOUNCE_MS);
    });

    // Observe <main> to reduce noise from global GitHub UI updates
    const target =
      document.querySelector("main") ??
      document.querySelector('[role="main"]') ??
      document.body;

    mutationObserver.observe(target, {
      childList: true,
      subtree: true,
    });

    console.log(
      `${LOG_PREFIX} MutationObserver attached to <${target.tagName.toLowerCase()}>`,
    );
  }

  // Setup
  document.addEventListener("turbo:load", handleTurboLoad);
  window.addEventListener("popstate", handlePopState);
  setupMutationObserver();
  console.log(`${LOG_PREFIX} Navigation observer initialized`);

  // Cleanup
  return () => {
    document.removeEventListener("turbo:load", handleTurboLoad);
    window.removeEventListener("popstate", handlePopState);
    if (mutationObserver) mutationObserver.disconnect();
    if (mutationTimeout) clearTimeout(mutationTimeout);
    console.log(`${LOG_PREFIX} Navigation observer cleaned up`);
  };
}
