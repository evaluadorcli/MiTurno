---
name: frontend-design
description: MiTurno frontend design standards for Vue 3 + Tailwind. Use when building or redesigning UI in vue-project — landing pages, login/register, dashboards, forms, or components — to keep the dark theme, purple accent palette, compact typography, centered layout, and accessible form UX consistent.
---

# MiTurno Frontend Design

Use this when building or reshaping UI in `vue-project`. The goal is a consistent, restrained, dark medical-product aesthetic: black sheets, thin purple borders, compact type, centered content, and accessible forms. Match existing screens before inventing new patterns.

## Stack and constraints

- Vue 3 + `<script setup lang="ts">`, Tailwind CSS v4, TypeScript.
- Icons: Iconify Material Design Icons via `unplugin-icons`, imported as `~icons/mdi/*`. Never use emojis as icons.
- Reuse existing components (`BaseButton`, `AppAlert`, layouts) before creating new ones.
- Respect scope: change only the requested surface. `AppHeader` and `AppFooter` currently render only on the landing, but still avoid touching unrelated views.
- The Prisma schema and `ARCHITECTURE.md` / `SPEC.md` are the source of truth for data and rules; UI never invents fields.

## Color system

Base is black; purple is an accent used for borders, focus, links, and buttons — not large fills (the auth brand panel is the only intentional purple gradient).

| Token | Hex | Use |
|---|---|---|
| Base | `neutral-950` (`#0a0a0a`) | Page background |
| Surface | `neutral-900` (`#171717`) | Cards, panels, inputs |
| Text primary | `#FBFAFF` / `text-white` | Headings, primary labels |
| Text secondary | `neutral-400` | Body copy |
| Accent | `#B8A7FF` | Eyebrows, links, icons, active states |
| Accent strong | `#6A5ACD` | Primary buttons, borders, step badges |
| Deep indigo | `#2A2455` | Gradient end in auth panel only |

Rules:
- Section dividers: `border-b border-[#6A5ACD]/20`.
- Card border: `border-[#6A5ACD]/20`; hover `border-[#6A5ACD]/50`.
- Primary button: `bg-[#6A5ACD] text-white hover:bg-[#7c6dd8]`.
- Secondary button: `bg-neutral-900 border border-[#6A5ACD]/40 text-white hover:bg-neutral-800`.
- Accent/ghost button: `bg-[#6A5ACD]/15 text-[#B8A7FF] border border-[#6A5ACD]/40`.
- Focus ring: `focus-visible:ring-2 focus-visible:ring-[#B8A7FF] focus-visible:ring-offset-2 focus-visible:ring-offset-neutral-950`.
- Do not introduce new brand colors; stay within this palette.

## Typography

Compact and centered. Do not make hero text oversized.

- Hero H1: `text-3xl sm:text-4xl lg:text-5xl` (only go larger if explicitly asked).
- Section titles: `text-2xl sm:text-3xl font-extrabold`.
- Card titles: `text-base` or `text-lg font-bold`.
- Body: `text-sm`, lead paragraph `text-base sm:text-lg`.
- Helper/meta: `text-xs` / `text-[11px]`.
- Eyebrow labels (allowed, keep small): `text-[11px] font-bold uppercase tracking-[0.14em] text-[#B8A7FF]`.
- Use a single sans family (current default). Avoid accenting single words in a headline purely for decoration.

## Layout and spacing

- Landing container: `mx-auto w-full max-w-5xl px-5`; hero content `max-w-4xl` centered.
- Landing sections: `py-16 lg:py-20`; separate sections with the flex gap on `<main>` (`flex flex-col gap-10 lg:gap-14`), not stacked borders alone.
- Section headers: centered, `mx-auto max-w-2xl text-center`.
- Full-height hero: `min-h-[calc(100svh-3.75rem)]` with `flex items-center` (3.75rem = sticky header height).
- Auth pages: split screen `grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]`, brand panel hidden below `lg`, form column `max-w-md`.
- Keep content centered and margins tight; do not leave large empty side gutters.
- Cards: `rounded-2xl border bg-neutral-900`, hover `-translate-y-0.5` plus border brighten. Step badges `bg-[#6A5ACD] text-white`.

## Navbar and footer

- Navbar: sticky, `bg-neutral-950/95 backdrop-blur`, `border-b border-[#6A5ACD]/25`; links `text-neutral-400 hover:text-[#B8A7FF]`; primary "Reservar Cita" uses the purple button.
- Footer: `border-t border-[#6A5ACD]/25`; headings `text-white`; links/icons `#B8A7FF`; muted copy `neutral-500`.
- Logo: use `@/assets/logo-isotipo.jpg` (white isotype on black) with `mix-blend-screen` on dark backgrounds so the black square disappears. Sizes: navbar `h-9 w-9`, footer `h-8 w-8`, auth `h-10 w-10`.

## Landing standards

Sections in this order, each anchored so navbar links work: hero (`#home`), portals/access, specialties (`#especialidades`), benefits (`#beneficios`), how it works (`#como-funciona`), FAQ (`#faq`), final CTA, footer.

- Hero: one clear value proposition, one primary + one secondary CTA. Do not add generic badge pills ("Plataforma médica inteligente"), decorative credential boxes, or trust stat lists.
- Avoid decorative steppers or numbered lists unless the content truly is a sequence.
- FAQ uses an accessible accordion (`aria-expanded`, `aria-controls`, region label).
- Do not invent marketing metrics or fake data.

## Form UX (login / register)

- Split-screen auth matching `LoginView`/`RegisterView`.
- Segmented control for modes (Paciente / Clínica); active uses purple.
- Group fields into sections with numbered badges only for real steps.
- Mark required fields with `*`; label optional fields "(opcional)".
- Password: show/hide toggle with eye icons; live "Mínimo 8 caracteres" check; `autocomplete="new-password"`.
- Inline errors: `text-xs text-rose-400`, with `aria-invalid` and `aria-describedby` pointing to the error id.
- Server errors use `AppAlert tone="danger"`.
- Submit button shows a loading label and disables while submitting.
- Input styling helper pattern:
  ```ts
  const inputBase =
    'mt-1.5 w-full rounded-lg border bg-neutral-950 px-3.5 py-2.5 text-sm text-white placeholder:text-neutral-600 transition focus:outline-none focus:ring-2'
  function inputClass(hasError: unknown): string {
    return `${inputBase} ${
      hasError
        ? 'border-rose-500/60 focus:ring-rose-500/20'
        : 'border-[#6A5ACD]/25 focus:border-[#6A5ACD]/60 focus:ring-[#6A5ACD]/30'
    }`
  }
  ```
- Keep base input classes free of border-color, then apply the state color — avoids Tailwind border conflicts.
- For password inputs use `style="padding-right: 2.75rem"` (not `pr-11`) so it beats `px-3.5`; place the eye button `absolute inset-y-0 right-0`.

## Accessibility and motion

- Semantic landmarks (`main`, `header`, `footer`, `nav`), real `<button>` vs `<a>`, visible focus states.
- Respect `prefers-reduced-motion`; use motion for feedback (open/close, loading), not scattered section reveals.
- Ensure contrast: body text `neutral-400` on `neutral-950`; accent text `#B8A7FF`.

## Copy

- Spanish, sentence case, active voice, buttons say exactly what happens ("Reservar cita ahora", "Crear cuenta de paciente").
- Errors explain what failed and how to fix it; empty states invite action.
- Keep each element to one job; no filler marketing tone.
