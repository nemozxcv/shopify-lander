# Advanced Layout, Alignment and Positioning

This update extends the existing nested Container system with deeper Flexbox/Grid layout controls and responsive positioning. It does not change the page JSON structure or migrate existing pages.

## Container controls

Select a Container and open the **Style** inspector tab.

- Flex direction, wrap, justify content, align items and align content.
- Grid column count, auto-flow, auto rows, and justify-items.
- Separate desktop row and column gaps.
- Separate tablet and mobile row and column gaps.
- Tablet/mobile direction, alignment, wrap and grid flow overrides.
- Full, boxed, narrow or custom content max-width, including separate tablet/mobile widths.
- Minimum height and general width/height/position controls from the shared style settings.

## Flex child controls

Select an element nested inside a Flexbox Container, then open **Style → Elementor Style Controls → Layout & Positioning**.

- Flex Grow
- Flex Shrink
- Flex Basis (auto, 40%, 240px, etc.)
- Align Self
- Order

Order changes the visual CSS order without rewriting the saved Puck content order. The Navigator continues to reflect the source structure.

## Grid item controls

Select an element nested inside a Grid Container, then use:

- Grid Column Start / End
- Grid Row Start / End
- Justify Self
- Align Self

The placement values are numeric grid lines. Leave them empty to use automatic placement.

## Responsive item controls

Within **Elementor Style Controls → Responsive Overrides**, set tablet and mobile values independently for:

- Width, height, min/max dimensions and display.
- Position and top/right/bottom/left offsets.
- Z-index.
- Flex grow, shrink, basis, align-self and order.
- Grid row/column start and end, and justify-self.
- Flex direction, justify/align settings, wrap and gap.
- Grid auto-flow and auto rows.

Tablet styles apply from 768px through 1023px. Mobile styles apply below 768px. Desktop remains the base style. An omitted mobile value falls back to the tablet value where CSS inheritance is defined, and otherwise to the desktop base.

## Positioning guidance

- Use **Relative** on a parent when absolutely positioned children need a local anchor.
- Use **Absolute** for overlays and positioned decorations; set offsets and z-index deliberately.
- Use **Sticky** for elements that should remain in view within their scroll context.
- Use **Fixed** sparingly because it is viewport-relative and may overlap other content.
- Use Flex Grow/Shrink/Basis for flexible columns; use Grid line placement when a component needs to span specific cells.
- Prefer responsive overrides rather than applying fixed desktop offsets to every screen size.

## Backward compatibility

- Existing Section/ColumnBox legacy DropZones are untouched.
- Existing Container slot data remains the same.
- Existing widget properties remain intact; new layout properties are optional.
- No database migration is required.
- The shared `resolveBlockStyle` function applies the same base and responsive values in editor preview and public page rendering.

## Validation

The update was checked for TypeScript/TSX syntax, focused type consistency of the style utility and Container renderer, responsive class-to-CSS coverage, and runtime style-resolution behavior for Flex, Grid and breakpoint overrides. A full Next.js production build still needs to be run in the target Windows environment after dependencies are installed.

```powershell
npm run lint
npx tsc --noEmit
npm run build
```
