# ResumeMatchAI design system

The single design reference for developers and coding agents working on `frontend/`.

## Philosophy

Professional, calm and readable. Hierarchy comes from type, spacing and thin borders. Indigo marks the brand and things people can act on. Green, amber, red and blue only carry meaning. No gradients, glass, glows or decorative icons.

## Where things live

| What | Where |
|---|---|
| All tokens and type styles | `app/globals.css` |
| Theme provider and browser colour sync | `components/theme-provider.tsx` |
| Theme switcher | `components/theme-switcher.tsx` |
| Browser chrome colours | `lib/theme.ts` |
| Shared primitives | `components/ui/` |

`:root` holds light values, `.dark` holds dark values, and `@theme inline` exposes both to Tailwind v4 as classes such as `bg-card`.

## Colour tokens

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F8FAFC` | `#09090B` | Page |
| `foreground` | `#0F172A` | `#FAFAFA` | Headings and main text |
| `card` | `#FFFFFF` | `#18181B` | Cards and panels |
| `popover` | `#FFFFFF` | `#27272A` | Menus and popovers |
| `muted`, `secondary` | `#F1F5F9` | `#27272A` | Quiet surfaces, tracks, neutral tags |
| `accent` | `#F1F5F9` | `#3F3F46` | Hover and highlighted menu items |
| `subtle-foreground` | `#475569` | `#D4D4D8` | Supporting text |
| `muted-foreground` | `#5B6B82` | `#A1A1AA` | Metadata and placeholders |
| `primary` | `#4F46E5` | `#818CF8` | Main actions, links, selection |
| `primary-hover` | `#4338CA` | `#A5B4FC` | Hover on primary |
| `primary-subtle` | `#EEF2FF` | `#1E1B4B` | Selected or highlighted areas |
| `primary-foreground` | `#FFFFFF` | `#09090B` | Text on primary |
| `border` | `#E2E8F0` | `#3F3F46` | Decorative borders |
| `input` | `#7C8BA1` | `#71717A` | Borders that show where a control is |
| `ring` | `#4F46E5` | `#818CF8` | Keyboard focus |

`accent` is the shadcn name for a hover surface. It is not a brand colour.

### Semantic colours

Each state has a text colour, a `-subtle` background and a `-border`.

| State | Light | Dark | Meaning |
|---|---|---|---|
| `success` | `#047857` | `#34D399` | Success, strong or matched |
| `warning` | `#B45309` | `#FBBF24` | Moderate, partial, needs attention |
| `destructive` | `#B91C1C` | `#F87171` | Errors, low scores, missing |
| `info` | `#1D4ED8` | `#60A5FA` | Neutral information |

Sidebar, `overlay` and `chart-1` to `chart-5` tokens also exist. Do not rely on chart colour alone: label each series.

### Changes from the original palette

- Light `input` was `#94A3B8`, 2.56:1 on white. Control borders need 3:1.
- Light `muted-foreground` was `#64748B`, 4.34:1 on `muted`. Text needs 4.5:1.
- Dark `accent` is one step lighter than `popover`, so highlighted menu items are visible.
- Text on dark `destructive` is near-black, because white fails on `#F87171`.

## Typography

Inter, loaded in `app/layout.tsx`.

| Class | Size and weight | Use |
|---|---|---|
| `type-page-title` | 30px, 36px from tablet up, 700 | One per page |
| `type-section-title` | 20px, 600 | Page sections |
| `type-card-title` | 16px, 600 | Card headings |
| `type-body` | 14px, 24px line height | Long text |
| `type-caption` | 12px | Metadata. Nothing smaller |
| `type-score` | 48px, 700, tabular | Main score |

These classes set no colour. Labels and buttons use `text-sm font-medium`. Add `tabular-nums` to scores, counts and percentages.

## Spacing, radius and shadow

- Use Tailwind's 4px scale. Typical values: `gap-4` between cards, `p-6` inside them, `gap-8` between page sections.
- Radius: `sm` 4px, `md` 8px for controls, `lg` 10px for grouped areas, `xl` 12px for cards.
- Shadow: `shadow-xs` or `shadow-sm` for cards, `shadow-md` and up for floating layers only.

## Component conventions

- Start from `components/ui/`. Fix a shared component before styling around it.
- `Badge` has `brand`, `success`, `warning`, `error`, `info` and neutral variants. `Alert` has `destructive`, `success`, `warning` and `info`. `Progress` takes a `tone`.
- Every control needs hover, focus-visible and disabled states, plus loading and error where they apply.
- Transitions last 150ms and apply to colour or transform only.
- Keep visible text in the feature's `strings.ts`. Avoid inline styles.

### Scores and keywords

- Score cut-offs live in `components/landing/score-tone.ts`: 75/50 for the resume score and 70/40 for job match.
- `ScoreCard` always shows the number, an icon, a text label and the note that the score is an estimate.
- `KeywordTags` takes `matched`, `partial`, `missing` or `neutral`. The API does not return partial matches yet.

### Progress

- Use `components/progress/OperationProgress.tsx` with the reducer in `lib/progress.ts` for any operation with several stages.
- `Progress` with a number is a measured value. With `null` it is indeterminate. Never invent a percentage or move the bar with a timer.
- Keep `OperationProgress` mounted while idle, so screen readers announce its first message.

### Links

- `components/links/TextLink.tsx` is the only style for links out of the app. It adds the new tab, `rel` and screen reader text.
- Text from a resume or the model goes through `LinkedText`, or `ContactValue` for a contact field. Both validate the URL in `lib/links.ts`.
- Set `showIcon` only on links that stand alone. Internal routes use `next/link`.

### Documents

The PDF report is built in `lib/report/`. Its colours are fixed in `report-styles.ts`. If you add a section to the results screen, add it to `report-document.ts` too.

A future resume or PDF preview must keep the document's own colours. Put it on a fixed white page inside a themed frame, and never apply theme tokens to exported files.

## Theme management

- `next-themes` is the only provider. It stores the choice in `localStorage` under `theme` and sets the `light` or `dark` class on `<html>` before first paint.
- The default is System, which follows operating system changes live.
- `suppressHydrationWarning` on `<html>` is required, because that class is set before React hydrates.
- The theme is unknown on the server. Prefer CSS tokens. If a component must read `useTheme()`, wait for the client as `ThemeSwitcher` does.

## Accessibility

Target WCAG 2.2 AA.

- Text 4.5:1, large text 3:1, control borders and meaningful graphics 3:1.
- Never signal a state by colour alone: add text or an icon.
- Icon-only buttons need an `aria-label`. Decorative icons need `aria-hidden="true"`.
- Every input needs a label. Errors use `Alert` or `role="alert"`.
- Reduced motion is handled globally in `app/globals.css`. Scripted scrolling must check it too.

## Adding a component

1. Use token classes only: no hex values, no `text-white`, no `bg-blue-500`.
2. Avoid `dark:`. If you need it, a token is probably missing.
3. Check Light and Dark at 375px and 1280px, then with the keyboard.

## Changing the palette

1. Edit the values in `:root` and `.dark` in `app/globals.css`.
2. If `background` changes, update `lib/theme.ts` too.
3. Recheck contrast for each text and surface pair, including the `-subtle` backgrounds.
4. Update the tables above.
