---
name: Forbidden Stars
description: Russian card library and rules reference
colors:
  canvas: "#121110"
  chrome: "#16140f"
  panel: "#1a1815"
  border: "#38332c"
  control-border: "#514b40"
  ink: "#ece8e1"
  muted: "#b0a89b"
  status-ink: "#bdb7ac"
  amber: "oklch(0.80 0.12 80)"
  amber-ink: "#1c1810"
  document-amber: "#d8a657"
typography:
  title:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "28px"
    fontWeight: 700
  body:
    fontFamily: "IBM Plex Sans, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "15px"
    lineHeight: 1.65
  label:
    fontFamily: "IBM Plex Mono, monospace"
    fontSize: "11px"
rounded:
  document-control: "6px"
  control: "8px"
  field: "9px"
  card: "12px"
  dialog: "14px"
spacing:
  mobile-gutter: "16px"
  desktop-gutter: "26px"
  grid-gap: "18px"
components:
  faction-choice:
    backgroundColor: "{colors.amber}"
    textColor: "{colors.amber-ink}"
    rounded: "{rounded.control}"
    padding: "9px 11px"
  search:
    textColor: "{colors.ink}"
    rounded: "{rounded.field}"
    padding: "9px 13px 9px 32px"
  question:
    backgroundColor: "{colors.panel}"
    textColor: "{colors.ink}"
    rounded: "{rounded.control}"
    padding: "17px 19px"
  pdf-download:
    backgroundColor: "{colors.document-amber}"
    textColor: "{colors.amber-ink}"
    rounded: "{rounded.document-control}"
---

## Overview

**Creative North Star: "Dark rules reference"**

Quiet controls keep cards and rulings in the foreground.

**Key Characteristics:**

- Warm charcoal and restrained borders.
- Amber for focus, current choices, and primary actions.
- Original card artwork and Russian rules text.

## Colors

The palette lives in `page/style/styles.css`. Faction colors identify content. Amber and a full border or underline identify selections.

## Typography

IBM Plex Sans carries controls and long answers. IBM Plex Mono serves small counts and metadata. Bundled game fonts preserve card typography and symbols.

## Layout

Desktop uses a 60 px header and a 236 px sidebar, narrowed at 900 px. At 720 px, use collapsible navigation and a native category picker. Browse with artwork first and search with text first. Keep the paired editions side by side at every width.

## Elevation & Depth

Use tone and borders for grouping. The display menu has a shadow. The card viewer and print dialog use dark scrims.

## Components

- Put the full card effect within reach of the artwork.
- Keep PDF actions together under a disclosure in the FAQ.
- In mobile print setup, link the cart and paper preview directly.

## Do's and Don'ts

- Do show keyboard focus and label essential actions.
- Do preserve card proportions and rules reading order.
- Don't use faction colors as controls.
- Don't use game fonts for interface labels.
