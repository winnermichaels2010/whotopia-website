import { useState } from "react";
import { ThemeContext } from "./ThemeContext";

function getInitial() {
  if (typeof window !== "undefined") {
    const stored = localStorage.getItem("theme");
    if (stored) return stored;
  }
  return "dark";
}

export function ThemeProvider({ children }) { // eslint-disable-line react/prop-types
  const [theme, setTheme] = useState(getInitial);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      localStorage.setItem("theme", next);
      return next;
    });
  }

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <div className={`theme-${theme}`}>{children}</div>
    </ThemeContext.Provider>
  );
}
