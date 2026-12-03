import { createContext, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { safeGetStorage, safeSetStorage } from "../utils/security";

const VALID_THEMES = new Set(["dark", "light"]);

function getInitialTheme() {
  const stored = safeGetStorage("theme");
  return VALID_THEMES.has(stored) ? stored : "dark";
}

function applyThemeClasses(safeTheme) {
  const root = window.document.documentElement;
  const body = window.document.body;

  if (safeTheme === "dark") {
    root.classList.add("dark");
    root.classList.remove("light");
    body.classList.add("dark");
    body.classList.remove("light");
  } else {
    root.classList.remove("dark");
    root.classList.add("light");
    body.classList.remove("dark");
    body.classList.add("light");
  }
}

function resolveOriginCoordinates(event) {
  if (typeof window === "undefined") {
    return { x: 0, y: 0, endRadius: 0 };
  }

  let x = window.innerWidth / 2;
  let y = window.innerHeight / 2;

  const target = event?.currentTarget;
  if (target && typeof target.getBoundingClientRect === "function") {
    const rect = target.getBoundingClientRect();
    x = rect.left + rect.width / 2;
    y = rect.top + rect.height / 2;
  } else if (typeof event?.clientX === "number" && typeof event?.clientY === "number" && (event.clientX !== 0 || event.clientY !== 0)) {
    x = event.clientX;
    y = event.clientY;
  }

  const endRadius = Math.hypot(
    Math.max(x, window.innerWidth - x),
    Math.max(y, window.innerHeight - y)
  );

  return { x, y, endRadius };
}

const ThemeContext = createContext({
  isDarkMode: true,
  theme: "dark",
  toggleDarkMode: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);
  const themeRef = useRef(theme);
  themeRef.current = theme;

  const activeTransitionRef = useRef(null);
  const fallbackWaveRef = useRef(null);

  // Sync DOM classes synchronously whenever theme changes
  useLayoutEffect(() => {
    const safeTheme = VALID_THEMES.has(theme) ? theme : "dark";
    applyThemeClasses(safeTheme);
  }, [theme]);

  useEffect(() => {
    const safeTheme = VALID_THEMES.has(theme) ? theme : "dark";
    if (!safeSetStorage("theme", safeTheme) && import.meta.env.DEV) {
      console.warn("Unable to save theme to localStorage");
    }
  }, [theme]);

  const toggleDarkMode = (event) => {
    const nextTheme = themeRef.current === "dark" ? "light" : "dark";
    const prefersReducedMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (prefersReducedMotion || typeof document === "undefined") {
      setTheme(nextTheme);
      return;
    }

    const { x, y, endRadius } = resolveOriginCoordinates(event);
    const isMobile = window.innerWidth < 768;
    const duration = isMobile ? 480 : 620;
    const easing = "cubic-bezier(0.16, 1, 0.3, 1)";

    // Modern GPU-accelerated View Transitions API (Origin-Anchored Lens Reveal)
    if (typeof document.startViewTransition === "function") {
      if (activeTransitionRef.current) {
        try {
          activeTransitionRef.current.skipTransition();
        } catch {
          // Ignore already-finished transitions
        }
      }

      const root = document.documentElement;
      root.classList.add("theme-transitioning");

      let transition;
      try {
        transition = document.startViewTransition(() => {
          flushSync(() => {
            applyThemeClasses(nextTheme);
            setTheme(nextTheme);
          });
        });
      } catch {
        root.classList.remove("theme-transitioning");
        setTheme(nextTheme);
        return;
      }

      activeTransitionRef.current = transition;

      transition.ready
        .then(() => {
          root.classList.remove("theme-transitioning");

          // Incoming theme blooms cleanly from the clicked button center
          root.animate(
            {
              clipPath: [
                `circle(0px at ${x}px ${y}px)`,
                `circle(${endRadius}px at ${x}px ${y}px)`,
              ],
              opacity: [0.88, 1],
            },
            {
              duration,
              easing,
              pseudoElement: "::view-transition-new(root)",
              fill: "both",
            }
          );

          // Outgoing theme subtly recedes into depth without pulling viewport edges
          root.animate(
            {
              transform: ["scale(1)", "scale(1.012)"],
              opacity: [1, 0.78],
            },
            {
              duration,
              easing,
              pseudoElement: "::view-transition-old(root)",
              fill: "both",
              transformOrigin: `${x}px ${y}px`,
            }
          );
        })
        .catch(() => {
          root.classList.remove("theme-transitioning");
        });

      transition.finished
        .finally(() => {
          root.classList.remove("theme-transitioning");
          if (activeTransitionRef.current === transition) {
            activeTransitionRef.current = null;
          }
        })
        .catch(() => {});

      return;
    }

    // Lightweight GPU fallback for browsers without View Transitions API
    setTheme(nextTheme);
    const waveEl = fallbackWaveRef.current;
    if (waveEl && typeof waveEl.animate === "function") {
      const size = endRadius * 2;
      waveEl.style.width = `${size}px`;
      waveEl.style.height = `${size}px`;
      waveEl.style.left = `${x - endRadius}px`;
      waveEl.style.top = `${y - endRadius}px`;
      waveEl.style.background =
        nextTheme === "light"
          ? "radial-gradient(circle, rgba(56,189,248,0.22) 0%, rgba(248,250,252,0.16) 45%, transparent 72%)"
          : "radial-gradient(circle, rgba(6,182,212,0.24) 0%, rgba(10,14,26,0.28) 45%, transparent 72%)";

      waveEl.animate(
        [
          { transform: "scale(0)", opacity: 0.9 },
          { transform: "scale(1)", opacity: 0 },
        ],
        { duration: 520, easing, fill: "forwards" }
      );
    }
  };

  const toggleTheme = toggleDarkMode;

  return (
    <ThemeContext.Provider
      value={{
        isDarkMode: theme === "dark",
        theme,
        toggleDarkMode,
        toggleTheme,
      }}
    >
      {children}
      {/* GPU fallback wave overlay (zero paint/layout unless triggered on unsupported browsers) */}
      <div
        ref={fallbackWaveRef}
        aria-hidden="true"
        className="fixed pointer-events-none rounded-full z-[9998] opacity-0"
        style={{ willChange: "transform, opacity" }}
      />
    </ThemeContext.Provider>
  );
};

export const useTheme = () => {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
};
