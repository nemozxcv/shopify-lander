# Container and Responsive Layout System

The visual editor includes a nested Container component for Flexbox and CSS Grid layouts. The advanced layout update builds on that component and the shared Elementor-style inspector controls.

## Container-level layout controls

- Flexbox and Grid layout modes with Row, Column, Centered Stack and 2/3/4-column presets.
- Flex direction, wrap, justify content, align items and align content.
- Grid column count, auto-flow, auto rows and justify-items.
- Separate desktop row and column gaps.
- Separate tablet and mobile row and column gaps.
- Tablet/mobile direction, alignment, wrap, grid-flow and column-count overrides.
- Full, boxed, narrow or custom content max-width, with separate tablet/mobile content widths.
- Minimum height and shared width, height, padding, margin, border and positioning settings.
- Nested Containers and supported content, marketing and commerce widgets.

## Flex child behavior

Select a widget or nested Container inside a Flexbox Container, then open **Style → Elementor Style Controls → Layout & Positioning**:

- Flex Grow and Flex Shrink.
- Flex Basis (`auto`, `40%`, `240px`, etc.).
- Align Self.
- Visual Order.

Order changes CSS visual order but does not rewrite the underlying saved component order; the Navigator continues to represent the saved structure.

## Grid item placement

Select a widget or nested Container inside a Grid Container:

- Grid Column Start / End.
- Grid Row Start / End.
- Justify Self.
- Align Self.

Placement is controlled with numeric grid lines. Leave the fields empty for automatic placement.

## Responsive styling and positioning

The shared Style inspector's **Responsive Overrides** object supports tablet and mobile values for:

- Width, height and min/max dimensions.
- Display.
- Position (`static`, `relative`, `absolute`, `fixed`, `sticky`) and top/right/bottom/left offsets.
- Z-index.
- Flex grow, shrink, basis, align-self and order.
- Grid row/column start and end, and justify-self.
- Flex direction, justify/align settings, wrap and gap.
- Grid auto-flow and auto rows.
- Typography and individual spacing values from the previous styling system.

Breakpoints: tablet is 768–1023px; mobile is below 768px. Desktop is the base. Omitted tablet/mobile values fall back to the base or previous breakpoint as defined by the responsive CSS.

## Positioning guidance

- Set a parent Container to **Relative** when its absolutely positioned children should be anchored to it.
- Use **Absolute** for overlays and decorative objects; configure offsets and z-index deliberately.
- Use **Sticky** for elements that should remain visible within their scroll context.
- Use **Fixed** sparingly because it is viewport-relative and may overlap other content.
- Prefer Flex Grow/Shrink/Basis for flexible columns and Grid line placement for explicit cell spans.
- Prefer responsive overrides instead of reusing fixed desktop offsets on mobile.
- Puck's native drag-and-drop interaction remains responsible for inserting and reordering components; these controls define their layout behavior after placement.

## Backward compatibility

- Existing Section and ColumnBox legacy DropZones are unchanged.
- Existing Puck Container slot content remains in the same JSON structure.
- Existing widget props remain optional; no page migration or database migration is required.
- Shared `resolveBlockStyle` and `getAdvancedClasses` logic applies styles in editor and published storefront renderers.
- No runtime dependency was added.

## Local verification

The modified TypeScript/TSX files pass syntax transpilation. A focused strict TypeScript check passes for `style-utils.ts` and `ContainerBlock.tsx` using temporary framework type declarations. Runtime smoke tests pass for Flex/Grid item properties, responsive positioning, container max-width variables and tablet/mobile alignment. Every generated responsive class has a corresponding CSS selector.

A full Next.js dependency-aware production build was not run: the package install could not complete offline because the Puck package was not cached in the environment. Run these commands on the Windows project after extraction:

```powershell
npm run lint
npx tsc --noEmit
npm run build
```
