/**
 * Runs a DOM state update inside `document.startViewTransition` when supported
 * and the user has not requested reduced motion; otherwise executes immediately.
 */
export function withViewTransition(update: () => void): void {
  if (typeof document === "undefined") {
    update();
    return;
  }

  const reduced =
    typeof window !== "undefined" &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { finished: Promise<void> };
  };

  if (reduced || typeof doc.startViewTransition !== "function") {
    update();
    return;
  }

  try {
    doc.startViewTransition(() => {
      update();
    });
  } catch {
    update();
  }
}
