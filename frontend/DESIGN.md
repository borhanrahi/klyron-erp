# Klyron ERP — Visual System v2

Operate-mode design system for the ERP workspace. The interface is dense, calm and precise:
hairline rules, tight radii, tabular figures and a single signal colour. Colour and type always
come from tokens in `app/globals.css`; screens inherit the system through the shared components
and semantic Tailwind classes.

Direction: **Midnight / Cobalt / Ember**. Cool porcelain canvas, deep midnight ink, cobalt for
actions and active states, ember for warnings and secondary signals. No violet, no glass
decoration, no gradient text, no `transition: all`.

## Tokens

Defined once in `@theme` in `app/globals.css`; `.dark` overrides the same names.

| Role | Light | Dark | Usage |
|---|---|---|---|
| `background` | `#f4f6f9` | `#0b1322` | App canvas |
| `card` / `surface` | `#ffffff` | `#111c2e` / `#18243a` | Panels and popovers |
| `foreground` | `#0c1524` | `#ecf1f8` | Primary text |
| `muted-foreground` | `#5a6779` | `#9aa8bd` | Secondary text, labels |
| `muted` / `border` | `#eef1f6` / `#e2e7ef` | `#1a2740` / `#24334a` | Wells and hairlines |
| `primary` | `#1f5eff` | `#5b8cff` | Actions, links, active nav |
| `accent` | `#e0562a` | `#ff8a5b` | Warning-adjacent signal |
| `success` / `warning` / `danger` / `info` | `#0e9f6e` / `#d97706` / `#e5484d` / `#0284c7` | lighter variants | Status only |

Radii run `xs 4px → 2xl 14px`, concentric. Shadows are one family with offset and soft blur;
a card gets a border **or** a shadow, never a glass blur.

Type: Inter via `next/font/google`, 14px body, tracking `-0.02em` to `-0.04em` on headings.
Use `.num` for anything that compares (tables, KPIs, IDs) to enable tabular figures.

## Breakpoints

Custom values only — the Tailwind defaults are not used.

| Prefix | Width | Target |
|---|---|---|
| `xs:` | 480px | Large phones |
| `sm:` | 640px | Small tablets |
| `md:` | 768px | Tablet, sidebar appears |
| `lg:` | 1024px | Small desktop |
| `xl:` | 1320px | Standard desktop |
| `2xl:` | 1600px | Large screens |

## Application primitives

Use these classes rather than composing new card/button styles per screen.

- `.panel` — hairline-bounded surface, 14px radius. `.panel-flat` for a borderless well.
- `.btn`, `.btn-primary`, `.btn-secondary`, `.btn-ghost`, `.btn-danger` — one button family,
  36px tall, press feedback via a 1px translate. One filled primary per screen.
- `.field` — inputs and selects, constant border, focus ring via `box-shadow`, never a border jump.
- `.badge`, `.badge-success`, `.badge-warning`, `.badge-danger`, `.badge-info`, `.badge-neutral`
  — status pills, sentence case, no decorative dots.
- `.data-table` — full-width, hairline rows only, no outer card, sentence-case heads.
- `.brand-mark`, `.skip-link`, `.skeleton`, `.num`.

Shared components in `components/common/`:

| Component | Contract |
|---|---|
| `DashboardLayout` | App frame, permissions + theme providers, mobile drawer, skip link, capped 1600px content |
| `Sidebar` | Permission-filtered navigation, collapsible sentence-case groups, active state |
| `TopNav` | Search palette (`⌘K` / `Ctrl+K`), notifications, theme toggle, account menu |
| `PageHeader` | Breadcrumbs, title, description, actions; one level of hierarchy |
| `KPICard` | Label, tabular figure, optional delta; no icon blob |
| `StatusBadge` | Thin wrapper over `.badge` variants |
| `ModuleHub` | Landing grid for module-root routes |
| `ConfirmModal` | Destructive confirmation with Escape handling |

## Rules

1. **Tokens only.** No literal colour or font family in components. Dynamic brand colours from
   the appearance settings page go through CSS custom properties on `:root`.
2. **No non-functional controls.** Buttons either act or navigate. Do not add SSO buttons, fake
   export buttons, `href="#"` links, or success states for requests that were never sent.
3. **No invented facts.** No testimonials, made-up metrics or "14-day trial" claims. Empty states
   say what is empty and offer one real action.
4. **Density with air.** Tables and forms are tight; sections are separated by generous space.
   More space above a heading than below it.
5. **Motion is micro only.** Hover and press use `transform` / `opacity` at 120–220ms. Never
   animate `width`, `height`, `top` or `left`; never `transition: all` (the global utility is
   constrained to safe properties). `prefers-reduced-motion` rests everything.
6. **Dark mode is derived from the same tokens.** Check every new component in both themes.
7. **Mobile.** Sidebars collapse into a drawer, tables scroll horizontally, one column below
   `md:`, touch targets at least 36px with 8px separation.
8. **Accessibility.** `label` on every field, `type` on every button, `aria-label` on icon-only
   controls, `aria-current` on active nav, `aria-pressed` on toggles, visible `:focus-visible`.

## Routes

Route groups `(auth)` and `(dashboard)` do not appear in URLs. The customer portal is a real
segment at `/portal/*` so its navigation resolves. Module-root pages (`/admin`, `/crm`,
`/finance`, `/inventory`, `/manufacturing`, `/pos`, `/projects`, `/settings`, `/support`) use
`ModuleHub`. Breadcrumbs point at `/dashboard`, never `/`.
