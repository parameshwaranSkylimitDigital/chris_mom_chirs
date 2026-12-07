import { createContext, useContext, useState, type ReactNode } from "react";

export type ThemeMode = "midnight" | "scandi";

const THEME_KEY = "chris_mom_theme";

interface ThemeContextValue {
  theme: ThemeMode;
  toggleTheme: () => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [theme, setTheme] = useState<ThemeMode>(() => {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "scandi" ? "scandi" : "midnight";
  });

  function toggleTheme() {
    setTheme((prev) => {
      const next: ThemeMode = prev === "midnight" ? "scandi" : "midnight";
      localStorage.setItem(THEME_KEY, next);
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div
        data-theme={theme}
        className="theme-shell min-h-dvh pt-4 transition-colors duration-300"
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error("useTheme must be used within ThemeProvider");
  }
  return ctx;
}
