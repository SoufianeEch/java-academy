# 0003. Co-located semantic CSS written with Tailwind @apply

- Status: accepted · Date: 2027-01-01 · Decided by: project owner

## Context
Long utility strings made the DOM hard to inspect and repeated the same patterns across screens.

## Decision
Every block and feature owns a CSS file next to its component. Class names are meaningful (BEM-lite, feature-prefixed);
Tailwind stays the engine through `@apply` and `@reference "../../app/globals.css"`.

## Consequences
- Inspecting the DOM shows what each element is (`reviews-table__message`, `panel__title`).
- Deleting a feature deletes its styles. Blocks carry their own styles wherever they are used.
- Slightly more files. One-off utilities are still allowed inside CSS, never as long strings in markup.
- Revisit when: a CSS-in-JS or CSS Modules need appears (e.g. style isolation between microfrontends).
