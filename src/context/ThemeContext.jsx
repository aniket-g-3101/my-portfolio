import { createContext, useContext, useEffect, useState } from "react";
import { safeGetStorage, safeSetStorage } from "../utils/security";

const VALID_THEMES = new Set(["dark", "light"]);

function getInitialTheme() {
  const stored = safeGetStorage("theme");
  return VALID_THEMES.has(stored) ? stored : "dark";
}

const ThemeContext = createContext({
  isDarkMode: true,
  theme: "dark",
  toggleDarkMode: () => {},
  toggleTheme: () => {},
});

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(getInitialTheme);

  useEffect(() => {
    const safeTheme = VALID_THEMES.has(theme) ? theme : "dark";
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

    if (!safeSetStorage("theme", safeTheme) && import.meta.env.DEV) {
      console.warn("Unable to save theme to localStorage");
    }
  }, [theme]);

  const toggleDarkMode = () => {
    setTheme((prev) => (prev === "dark" ? "light" : "dark"));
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
