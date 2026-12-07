const TOAST_ID = "ci-log-lens-toast";
const TOAST_DURATION_MS = 4000;

/**
 * Show a temporary toast notification at the bottom of the page.
 * Uses plain DOM + inline styles to avoid Tailwind/React dependencies
 * and CSS conflicts with GitHub's page styles.
 */
export function showToast(
  message: string,
  variant: "info" | "error" = "info",
): void {
  const existing = document.getElementById(TOAST_ID);
  if (existing) existing.remove();

  const toast = document.createElement("div");
  toast.id = TOAST_ID;
  toast.textContent = message;
  Object.assign(toast.style, {
    position: "fixed",
    bottom: "80px",
    right: "16px",
    zIndex: "10000",
    padding: "12px 20px",
    borderRadius: "8px",
    fontSize: "14px",
    fontFamily:
      "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif",
    fontWeight: "500",
    color: "#fff",
    backgroundColor: variant === "error" ? "#d1242f" : "#1f6feb",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    transition: "opacity 0.3s ease, transform 0.3s ease",
    opacity: "0",
    transform: "translateY(8px)",
  });

  document.body.appendChild(toast);

  requestAnimationFrame(() => {
    toast.style.opacity = "1";
    toast.style.transform = "translateY(0)";
  });

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateY(8px)";
    setTimeout(() => toast.remove(), 300);
  }, TOAST_DURATION_MS);
}
