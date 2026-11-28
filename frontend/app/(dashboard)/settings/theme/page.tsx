"use client";

import { useEffect, useState } from "react";
import { useTheme } from "@/components/common/ThemeProvider";
import { PageHeader } from "@/components/common/PageHeader";
import { Palette, Sun, Moon, Check } from "lucide-react";

const accents = [
  { name: "Copper", value: "#b8532a" },
  { name: "Brass", value: "#a67c2e" },
  { name: "Sage", value: "#2f7d63" },
  { name: "Oxblood", value: "#8f3b4a" },
  { name: "Graphite", value: "#46433e" },
];

const ACCENT_KEY = "klyron-accent";

export default function ThemePage() {
  const { theme, setTheme } = useTheme();
  const [accent, setAccent] = useState("#b8532a");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(ACCENT_KEY);
      if (saved) setAccent(saved);
    } catch { /* storage unavailable */ }
  }, []);

  useEffect(() => {
    const effective = theme === "dark"
      ? `color-mix(in srgb, ${accent} 58%, white)`
      : accent;
    const root = document.documentElement;
    root.style.setProperty("--color-primary", effective);
    root.style.setProperty("--color-primary-hover", theme === "dark"
      ? `color-mix(in srgb, ${accent} 76%, white)`
      : `color-mix(in srgb, ${accent} 82%, #000)`);
    root.style.setProperty("--color-ring", effective);
  }, [accent, theme]);

  function applyAccent(value: string) {
    setAccent(value);
    try { localStorage.setItem(ACCENT_KEY, value); } catch { /* storage unavailable */ }
  }

  return (
    <>
      <PageHeader
        title="Appearance"
        description="Choose the workspace theme and the colour used for actions and active states."
        icon={<Palette className="h-6 w-6" />}
        breadcrumbs={[{ label: "Settings", href: "/settings" }, { label: "Appearance" }]}
      />

      <div className="grid max-w-4xl grid-cols-1 gap-4 lg:grid-cols-2">
        <section className="panel p-6">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Theme</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">Applies to every screen you open.</p>
          <div className="mt-5 grid grid-cols-2 gap-3">
            {[
              { id: "light" as const, label: "Light", icon: Sun },
              { id: "dark" as const, label: "Dark", icon: Moon },
            ].map(({ id, label, icon: Icon }) => {
              const active = theme === id;
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setTheme(id)}
                  className={`flex items-center gap-3 rounded-md border p-4 text-left transition-colors ${
                    active ? "border-primary bg-primary/5 text-primary" : "border-border text-foreground hover:border-primary/40"
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span className="flex-1 text-[13px] font-medium">{label}</span>
                  {active && <Check className="h-4 w-4 shrink-0" />}
                </button>
              );
            })}
          </div>
        </section>

        <section className="panel p-6">
          <h2 className="text-[15px] font-semibold tracking-[-0.01em]">Accent colour</h2>
          <p className="mt-1 text-[12px] text-muted-foreground">Used for primary actions, links and selected items.</p>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {accents.map((item) => {
              const active = accent.toLowerCase() === item.value;
              return (
                <button
                  key={item.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => applyAccent(item.value)}
                  className={`flex items-center gap-2.5 rounded-md border p-3 text-left text-[12px] font-medium transition-colors ${
                    active ? "border-primary bg-primary/5" : "border-border hover:border-primary/40"
                  }`}
                >
                  <span className="h-4 w-4 shrink-0 rounded-full" style={{ backgroundColor: item.value }} aria-hidden="true" />
                  {item.name}
                </button>
              );
            })}
          </div>
          <div className="mt-5 border-t border-border pt-4">
            <label htmlFor="custom-accent" className="mb-1.5 block text-[12px] font-medium">Custom colour</label>
            <div className="flex items-center gap-3">
              <input
                id="custom-accent"
                type="color"
                value={accent}
                onChange={(e) => applyAccent(e.target.value)}
                className="h-9 w-11 cursor-pointer rounded-md border border-border bg-card p-0.5"
              />
              <input
                type="text"
                value={accent}
                onChange={(e) => { if (/^#[0-9a-fA-F]{6}$/.test(e.target.value)) applyAccent(e.target.value); }}
                aria-label="Accent colour hex value"
                className="field num flex-1"
              />
            </div>
          </div>
        </section>
      </div>
    </>
  );
}
