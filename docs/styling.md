# Styling

Read before writing or changing any component styles.

- **Tailwind** for typography, simple colors, and simple layout that is the same at every width (`flex`, `grid`, `gap-4`, `text-muted`).
- **CSS Modules** (`Component.module.css`, colocated) for anything custom: custom layout and arrangement, hover/transition effects, pseudo-elements, complex selectors, component variants.
- **Layout that changes with the screen** goes in the component's CSS Module as `@media` queries, never in Tailwind responsive variants (`sm:`, `min-[600px]:`, `max-[…]:`). Write the narrow layout first and order the queries from narrow to wide.
- The media-query rule applies to new code and to code a change touches. Older code that breaks it is moved over when it is next changed.
- Both read the same design tokens defined in `src/app/globals.css` — Tailwind via `@theme` (`bg-surface`, `text-accent`), CSS Modules via `var(--color-surface)`. Add new colors as tokens there; don't hard-code hex values in components.
- Combining both on one element is fine: `className={\`${styles.card} flex gap-3 p-6\`}`.
- Do not use `@apply` in CSS Modules; use plain CSS.
