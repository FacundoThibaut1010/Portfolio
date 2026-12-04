# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

```bash
npm run dev       # Start dev server (Vite, localhost:5173)
npm run build     # TypeScript compile + Vite production build
npm run preview   # Preview production build locally
npm run lint      # ESLint check
```

There are no tests in this project.

## Architecture

Single-page portfolio built with React 18 + TypeScript + Vite + Tailwind CSS + Framer Motion.

**Root controller — `src/App.tsx`**
Manages all global state: `lang` (EN/ES), `activeSection` (scroll-spy), and `isProjectOpen` (locks body scroll on mobile when a project modal is open). The Navigation component is conditionally hidden while a project modal is open. All section components and the layout components receive `t` (the active translation object) as a prop.

**Sections** live in `src/components/sections/` — Hero, About, Skills, Work, Contact — rendered in order inside App.tsx.

**Internationalization — `src/data/translations.ts`**
All UI strings are centralized here in two objects (`en` / `es`). Keys follow the pattern `section_property` (e.g. `hero_title`, `nav_about`, `contact_send`). The `t` prop is typed as `Translations` (`Record<TranslationKey, string>`); add a new key to both language objects. `TranslationKey` is exported for type-safe access when needed.

**Project data — `src/data/projects.tsx`**
`getProjects(t)` returns the projects array, using translation keys for descriptive text so projects are bilingual. Add new projects here. Tech stack icon images are loaded from `public/projets/` (note: folder name is "projets", not "projects").

**Skills sphere — `src/components/SkillSphere.tsx`**
Used by the Skills section (and `SKILL_TOTAL` by About).

**Tech logos — `src/components/ui/TechLogo.tsx`**
Small logo tiles (simple-icons SVGs, keyed by lowercase tech name) shown for project stacks on phones. Add a tech there when a project uses a new one.

**SEO / link previews — `index.html`**
Meta, Open Graph and JSON-LD. `%SITE_URL%` is filled at build time by the `siteUrl` plugin in `vite.config.ts` (`SITE_URL` env, else Vercel's production domain). Preview image: `public/og-image.jpg` (1200×630).

**Animations — `src/utils/animations.ts`**
Shared Framer Motion variant presets (`containerVariants`, `itemVariants`, `codeContainerVariants`, `codeLineVariants`). Sections use `whileInView` with these variants for scroll-triggered entrance animations.

**Navigation**
- Desktop: fixed vertical bar on the right (`lg:flex`, hidden below lg).
- Mobile: fixed top bar + fullscreen overlay menu (`lg:hidden`). The `LanguageSelector` component is desktop-only (`hidden lg:block` in App.tsx); the mobile overlay includes inline language toggle buttons.
- Scroll-spy: `IntersectionObserver` in App.tsx watches each section id and updates `activeSection`, which the Navigation uses to highlight the current section.
