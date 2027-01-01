"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";
import { Button } from "@/components/ui/button";

export function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const dark = resolvedTheme === "dark";
  return (
    <Button variant="ghost" size="icon" aria-label="Basculer entre le thème clair et le thème sombre" onClick={() => setTheme(dark ? "light" : "dark")}>
      <Sun className="theme-toggle__sun" aria-hidden />
      <Moon className="theme-toggle__moon" aria-hidden />
    </Button>
  );
}
