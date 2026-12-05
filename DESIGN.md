---
name: Blake — Portfolio
description: A bilingual portfolio for WhiteBeard and Habitat in an optical gallery.
colors:
  primary: "#d7eda9"
  primary-hover: "#e7fac5"
  ink: "#17201c"
  paper: "#eeeee4"
  moss: "#131b19"
  light-text: "#efefe1"
  lens: "#304137e8"
  case-surface: "#203027"
  focus: "#78a76e"
typography:
  display:
    fontFamily: "Unbounded, Manrope, system-ui, sans-serif"
    fontSize: "194px"
    fontWeight: 550
    lineHeight: 0.96
    letterSpacing: "-0.075em"
  headline:
    fontFamily: "Unbounded, Manrope, system-ui, sans-serif"
    fontSize: "91px"
    fontWeight: 550
    lineHeight: 1.08
    letterSpacing: "-0.075em"
  project-title:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "50px"
    fontWeight: 650
    lineHeight: 1.1
    letterSpacing: "-0.053em"
  body:
    fontFamily: "Manrope, system-ui, sans-serif"
    lineHeight: 1.6
  action:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "14px"
    fontWeight: 800
  control:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "13px"
    fontWeight: 700
  label:
    fontFamily: "Manrope, system-ui, sans-serif"
    fontSize: "12px"
    fontWeight: 750
    letterSpacing: "0.14em"
rounded:
  pill: "999px"
  media: "8px"
  inset-media: "6px"
  dialog: "16px"
spacing:
  action-gap: "12px"
  segment-inset: "3px"
  segment-gap: "4px"
  mobile-edge: "20px"
components:
  button-primary:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    height: "52px"
    padding: "0 19px"
  button-primary-hover:
    backgroundColor: "{colors.primary-hover}"
  button-outline:
    backgroundColor: "transparent"
    textColor: "{colors.light-text}"
    typography: "{typography.action}"
    rounded: "{rounded.pill}"
    height: "52px"
    padding: "0 19px"
  navigation:
    backgroundColor: "{colors.lens}"
    textColor: "{colors.light-text}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "{spacing.segment-inset}"
  segmented-control:
    backgroundColor: "{colors.lens}"
    textColor: "{colors.light-text}"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "{spacing.segment-inset}"
  segmented-control-selected:
    backgroundColor: "{colors.primary}"
    textColor: "{colors.ink}"
  project-media:
    rounded: "{rounded.media}"
  project-dialog:
    backgroundColor: "{colors.case-surface}"
    textColor: "{colors.paper}"
    rounded: "{rounded.dialog}"
---

# Design System for Blake — Portfolio

## Overview

**Creative North Star** · Optical gallery

Large Unbounded typography and a sculpted ring share the opening view. Dark moss, reflective metal and a faint grid give the introduction depth. The work section uses a pale ground so each project image can retain its own color and composition. Contact returns to deep moss.

- Bilingual Unbounded headings and Manrope body copy with the same hierarchy in Russian and English.
- Original procedural 3D and live glass optics on controls and larger lenses.
- Project screenshots as the focal points of a two-item gallery.

## Colors

- **Pale lime** marks primary actions, pressed segments and the wordmark dot. The brighter lime belongs to primary hover.
- **Deep moss and warm white** frame the entrance and contact. **Paper and dark ink** give the work gallery its light ground and high-contrast type.
- **Lens green** is the solid glass fallback with rim highlights. **Case surface** supports a dark, readable detail panel. **Focus green** outlines keyboard-active controls.

## Typography

Use the local Latin and Cyrillic cuts of Unbounded and Manrope. Display and section titles use close tracking and compact line height. Their frontmatter sizes are the desktop caps. The hero sets Blake’s name on one line. Section headings can break freely as space narrows. Keep descriptive copy in compact measures. Reserve tracked uppercase for eyebrow labels.

## Layout

The shared content wrapper maxes out at 1540px with fluid side gutters from 20px to 100px. On desktop, set the opening title on the left and scale the ring by viewport width and height on the right. An about section places copy next to glass lenses over contour lines. The stack uses four groups with short descriptions. The gallery pairs two case studies. The case dialog balances copy with a large visual.

At 800px the detail panel stacks. On portrait tablets and phones the ring moves below the top-aligned copy. At 560px the gallery becomes one column and header controls tighten around 44px targets for the language buttons. The ring scales down further on short phones and the nav tightens again at 365px.

## Elevation & Depth

Use radial moss lighting and fine rules to establish depth. The ring uses directional highlights and a soft drop shadow. In the gallery, WhiteBeard has an inset screenshot with its own shadow, while Habitat fills the stage edge to edge. Chromium glass controls generate a bevel displacement map sized to the element and refract the live backdrop. The fallback uses a solid green body, a fine border and inset highlights.

## Shapes

Reserve pill silhouettes for actions and segmented controls. Use circular action arrows and a circular close control. Keep the corners of image stages shallow, with a slightly smaller radius on inset screenshots. Use softer corners on the detail dialog.

## Components

- **Actions** pair short labels with directional arrows. Use a lime fill for the main action and a fine outline for secondary links. Hover lifts a control slightly and press settles it. Keyboard focus uses a visible offset outline.
- **Glass navigation and segments** use a tinted rim, subtle hover fill and lime selection. The language and time-of-day selectors expose their selected state through `aria-pressed`.
- **Project tiles** pair wide imagery with a simple metadata row and a refractive circular arrow over the imagery. Hover gently scales the image and lifts the arrow. The full tile opens the project dialog.
- **Project dialog** pairs title, summary and actions with project media. The glass close control sits at the upper right. Habitat adds a Morning/Night selector over the media.
- **Sculpture** uses a twisted, ridged mesh drawn in WebGL with reflective green and silver highlights. The ring drifts and responds to pointer movement. The pause control and reduced-motion preference keep it still. A matching image covers unsupported or lost WebGL. Separate scroll timelines move the decorative lenses and zoom case imagery. Reduced motion keeps these at rest.

## Do's and Don'ts

- Do give the opening title and original ring room to read as separate shapes.
- Do let project imagery carry the gallery and keep metadata immediately below it.
- Do preserve keyboard focus and the solid glass and static sculpture fallbacks.
