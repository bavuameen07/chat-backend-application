---
name: "CHIT CHAT"
description: "A calm, precision-crafted messaging platform design system blending Apple-grade clarity with Linear-level speed and focus."
---

## Overview

**CHIT CHAT** (*"Good conversations. Better connections."*) is a modern, high-craft messaging platform built for clarity, warmth, and speed. Designed for creative teams, close-knit communities, and professionals who value thoughtful communication, the interface combines crisp off-white and pure white surfaces with deep indigo (`#4F46E5`) primary actions, deep navy (`#172554`) typographic anchors, and subtle sky-blue (`#38BDF8`) accents.

The visual language is **Minimalist Corporate-Modern**: generous breathing room, razor-thin `#E8EAF2` borders, restrained ambient shadows, and tabular precision. Decorative clutter, neon glows, heavy gradients, and glassmorphism are strictly avoided so conversations remain the hero.

## Colors

The palette centers on calm neutral surfaces (`#F7F8FC` canvas background and `#FFFFFF` cards) paired with Indigo (`#4F46E5`) for primary actions and selected states, Deep Navy (`#172554`) for high-contrast brand anchors, and Sky Blue (`#38BDF8`) for subtle presence and accent cues.

- **Primary (`#4F46E5`):** Used for primary buttons, active conversation selection, sent message bubbles, and focus rings.
- **Deep Brand (`#172554`):** Used for strong editorial contrast, dark brand panels, and high-emphasis headings.
- **Accent (`#38BDF8`):** Used sparingly for subtle highlights, landing page hero accents, and secondary indicators.
- **Success (`#16A34A`):** Reserved strictly for online presence dots, read/verified states, and positive confirmations.
- **Muted (`#EEF2FF`):** Used for active sidebar items, subtle hover states, and soft icon containers.

```yaml
colors:
  background: "#F7F8FC"
  surface: "#FFFFFF"
  surface-subtle: "#F7F8FC"
  surface-hover: "#F2EFFF"
  on-surface: "#111827"
  on-surface-variant: "#637389"
  primary: "#4F46E5"
  on-primary: "#FFFFFF"
  muted: "#EEF2FF"
  on-muted: "#172554"
  deep-brand: "#172554"
  on-deep-brand: "#FFFFFF"
  accent: "#38BDF8"
  on-accent: "#001E2C"
  accent-container: "#E3F3FF"
  on-accent-container: "#00354A"
  success: "#16A34A"
  on-success: "#002109"
  success-container: "#DCFCE7"
  on-success-container: "#003914"
  error: "#BA1A1A"
  on-error: "#FFFFFF"
  error-container: "#FFEDEA"
  on-error-container: "#410002"
  border: "#E8EAF2"
  outline: "#64748B"
  outline-variant: "#E8EAF2"
```

## Typography

**Inter** powers all display, heading, and body copy for its crisp geometric proportions, open apertures, and exceptional legibility at small UI sizes. **Spline Sans Mono** is used for timestamps, keyboard shortcuts, and technical metadata with `tabular-nums`. Display sizes are reserved exclusively for the marketing landing page and auth split panels; the messaging dashboard uses compact, scannable type (`11px`–`18px`).

```yaml
typography:
  display-lg:
    fontFamily: "Inter"
    fontSize: 48px
    fontWeight: 700
    lineHeight: 56px
    letterSpacing: -1.2px
  display-lg-mobile:
    fontFamily: "Inter"
    fontSize: 32px
    fontWeight: 700
    lineHeight: 38px
    letterSpacing: -0.6px
  display-md:
    fontFamily: "Inter"
    fontSize: 36px
    fontWeight: 700
    lineHeight: 44px
    letterSpacing: -0.8px
  display-md-mobile:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 700
    lineHeight: 34px
    letterSpacing: -0.5px
  headline-lg:
    fontFamily: "Inter"
    fontSize: 28px
    fontWeight: 600
    lineHeight: 36px
    letterSpacing: -0.5px
  headline-md:
    fontFamily: "Inter"
    fontSize: 22px
    fontWeight: 600
    lineHeight: 28px
    letterSpacing: -0.3px
  headline-sm:
    fontFamily: "Inter"
    fontSize: 18px
    fontWeight: 600
    lineHeight: 24px
    letterSpacing: -0.2px
  title-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 600
    lineHeight: 22px
    letterSpacing: -0.1px
  title-md:
    fontFamily: "Inter"
    fontSize: 15px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: -0.1px
  title-sm:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 600
    lineHeight: 20px
    letterSpacing: 0px
  body-lg:
    fontFamily: "Inter"
    fontSize: 16px
    fontWeight: 400
    lineHeight: 24px
    letterSpacing: 0px
  body-md:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 400
    lineHeight: 20px
    letterSpacing: 0px
  body-sm:
    fontFamily: "Inter"
    fontSize: 13px
    fontWeight: 400
    lineHeight: 18px
    letterSpacing: 0px
  label-lg:
    fontFamily: "Inter"
    fontSize: 14px
    fontWeight: 500
    lineHeight: 20px
    letterSpacing: 0px
  label-md:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.1px
  label-sm:
    fontFamily: "Inter"
    fontSize: 12px
    fontWeight: 500
    lineHeight: 16px
    letterSpacing: 0.2px
  mono-sm:
    fontFamily: "Spline Sans Mono"
    fontSize: 12px
    fontWeight: 400
    lineHeight: 16px
    letterSpacing: 0px
```

## Layout & Spacing

CHIT CHAT uses a **4px / 8px spatial grid**:
- **Desktop Messaging Shell (`>=1024px`):** Three-panel layout with a `280px` left navigation sidebar, `320px` middle conversation list, and fluid remaining-width chat workspace.
- **Tablet (`768px–1023px`):** Two-panel layout with collapsible navigation drawer and conversation + active thread split.
- **Mobile (`<768px`):** Single-screen navigation between conversation list and full-screen active thread, with `44px` minimum touch targets.
- **Marketing & Auth:** Centered `1200px` max-width container with `24px` page gutters on desktop and `16px` on mobile.

```yaml
spacing:
  xs: 4px
  sm: 8px
  md: 12px
  lg: 16px
  xl: 24px
  2xl: 32px
  3xl: 48px
  4xl: 64px
```

## Elevation & Depth

Hierarchy is established primarily through **surface contrast** (`#F7F8FC` background vs. `#FFFFFF` cards) and **1px hairline borders** (`#E8EAF2`). Shadows are ultra-subtle (`0 1px 2px rgba(17, 24, 39, 0.04)` for cards, `0 12px 32px rgba(23, 37, 84, 0.08)` for landing hero compositions and modals). Glassmorphism and heavy drop shadows are avoided inside the messaging workspace.

## Shapes

Corners are crisp, friendly, and restrained—never oversized pill cards.
- **Inputs & Buttons:** `10px` (`DEFAULT`) for a modern, approachable feel.
- **Cards & Panels:** `12px` (`md`) or `16px` (`lg`).
- **Message Bubbles:** `16px` (`lg`) with a tighter `4px` (`xs`) tail corner on the sender/receiver edge (`rounded-lg rounded-br-xs` for sent, `rounded-lg rounded-bl-xs` for received).
- **Avatars & Badges:** `9999px` (`full`).

```yaml
rounded:
  xs: 4px
  sm: 6px
  DEFAULT: 10px
  md: 12px
  lg: 16px
  xl: 20px
  full: 9999px
```

## Motion & Micro-interaction

Motion is fast, purposeful, and calm. Interactive state transitions (`hover`, `focus`, active conversation selection) land in `120ms`. Modals, drawers, and incoming messages enter with a smooth deceleration curve (`200ms`). The typing indicator uses three staggered dots with gentle opacity/vertical pulse. Layout-thrashing `transition-all` is avoided; only `transform`, `opacity`, and color properties animate.

```yaml
motion:
  state-change:
    duration: 120ms
    delay: 0ms
    timingFunction: ease-out
  surface-enter:
    duration: 200ms
    delay: 0ms
    timingFunction: cubic-bezier(0.2, 0, 0, 1)
  surface-exit:
    duration: 150ms
    delay: 0ms
    timingFunction: cubic-bezier(0.3, 0, 1, 1)
  message-arrive:
    duration: 180ms
    delay: 0ms
    timingFunction: cubic-bezier(0.16, 1, 0.3, 1)
```

## Voice & Content Strategy

- **Tone:** Warm, clear, and human without being cutesy. Copy sounds like a thoughtful teammate ("Good conversations. Better connections.", "No unread messages — you're all caught up.").
- **Capitalisation:** Sentence case for all UI labels, navigation items, headings, and buttons (`New message`, `Create account`, `Explore features`).
- **Action labels:** Verb-first, outcome-specific (`Send message`, `Start conversation`, `Save changes`).
- **Timestamps:** Concise 12-hour format (`10:42 AM`, `Yesterday`, `Mon`) rendered with `tabular-nums`.

## Components

Component implementations live as individual HTML sticker sheet files in
`components/`. Each file contains the canonical, styled HTML components with
`<!-- COMPONENT: name -->` comment markers. Read each file before use.

- **Avatar** → `@components/avatar.html` — `avatar-image`, `avatar-editable`
- **Button** → `@components/button.html` — `button-primary`, `button-icon`, `button-with-icon`
- **Card** → `@components/card.html` — `card-elevated`, `card-action`, `card-interactive`, `card-interactive-2`
- **Input Field** → `@components/input-field.html` — `input-field-text`, `input-field-icon`
- **Tabs** → `@components/tabs.html` — `tabs-horizontal`, `tabs-with-icon`
- **Typography** → `@components/typography.html` — `typography-display`, `typography-body`, `typography-label`

## Do's and Don'ts

- **Do** keep the messaging dashboard fast, clean, and light-first (`#F7F8FC` and `#FFFFFF`).
- **Do** use `#4F46E5` (`primary`) for selected conversation states, sent message bubbles, and primary CTAs.
- **Do** use the custom CHIT CHAT minimal chat-bubble wordmark consistently across every screen.
- **Don't** use oversized typography inside the messaging dashboard.
- **Don't** use glassmorphism everywhere, excessive neon, or random floating elements in the chat dashboard.
- **Don't** design unsupported actions (like forgot password reset flows or file attachments if not supported) as if they are live functional backends—keep unsupported links clearly visual/static.
