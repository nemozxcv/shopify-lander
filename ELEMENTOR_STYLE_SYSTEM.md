# Elementor-style Controls — Phase 2

This update adds a shared, JSON-backed style system to the existing Puck editor. It does not replace Puck, change the database schema, or modify the draft/publish API.

## Where the settings live

Each component stores its settings in `props.elementorStyle`. The page document already persists component props, so no SQL migration is required.

The same `puckConfig` and style resolver are used by the editor canvas and the public page renderer. This keeps preview and published output on the same styling path.

## Inspector groups

When a component is selected, its inspector includes **Elementor Style Controls — Desktop Base / Tablet / Mobile**:

- **Typography:** font family, size, weight, line height, letter spacing, alignment, transform, italic and text color.
- **Layout & Positioning:** width, dimensions, display, flex direction, alignment, gap, position offsets and z-index.
- **Spacing:** independent padding and margin values on all four sides.
- **Background:** solid color, CSS gradient, image URL, sizing, position and repeat.
- **Border:** width, style, color and radius.
- **Effects & Animation:** opacity, shadow, transform, transition, hover background/text/transform and entrance animation.
- **Responsive Overrides:** tablet and mobile overrides for font size, line height, letter spacing, text alignment, spacing, width, max width, min height and display.

Color controls include a native picker plus a text field for CSS color values such as hex and rgba.

## Responsive breakpoints

- Desktop base: 1024px and wider.
- Tablet overrides: 768px to 1023px.
- Mobile overrides: below 768px.

Only explicitly configured responsive properties override the desktop base. Unset properties keep their desktop value.

## Supported component coverage

The shared controls are included in all registered layout, basic, legacy-compatibility, commerce and marketing components, including Section, ColumnBox, Hero, BuyBox, Testimonials, FAQ, CountdownBanner, Heading, Text, Button, Image, SpacerDivider, IconBox and NewsletterForm.

## Rendering and safety notes

- Legacy flat style props remain supported for existing saved templates.
- New grouped settings take precedence over legacy values when both are set.
- CSS gradients are accepted only when they begin with a supported gradient function.
- Background image URLs are limited to HTTP(S) URLs and root-relative paths.
- Custom CSS class and element ID controls remain available.
- Arbitrary CSS text and custom JavaScript execution are not added in this phase.
- Hover effects are disabled on devices that do not support fine pointer hover.
- Entrance effects respect `prefers-reduced-motion`.

## Validation

- `npx tsc --noEmit`: passed.
- ESLint across `src`: zero errors; three existing `<img>` performance warnings remain.
- Style resolver smoke test: passed for base styles, responsive variables, hover effects and entrance animation classes.
- Production build: not verified in this Linux environment. The uploaded dependency tree contains the Windows SWC package; Next.js attempted to download the Linux SWC binary, but network access to npm was unavailable.
