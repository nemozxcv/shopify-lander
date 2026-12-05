# Shopify Lander Hub — Editor Experience 2.0

## What changed

This milestone refines editor typography and everyday usability, then adds an integrated visual Navigator and layer-management workflow.

### 1. Typography and font-size controls

- Added a compact numeric font-size input, slider, common size presets and reset control.
- Applied the same font-size control to desktop typography and tablet/mobile font-size overrides.
- Kept editor interface typography separate from merchant-authored storefront typography.
- Revision timestamps use a deterministic `en-IN` locale and `Asia/Kolkata` time zone to avoid server/browser locale mismatches.

### 2. Editor UX

- Preserved the existing Puck editor, component registry, Content / Style / Advanced inspector, responsive previews and existing page data.
- The Navigator layer count includes nested blocks and legacy drop-zone content.
- Refined Navigator search, hierarchy rows, selection feedback, context actions and keyboard focus styling.

### 3. Visual Navigator

- Implemented as a Puck plugin, not as a disconnected second page model.
- Reads the serialized Puck `content`, modern Container slots and legacy named zones.
- Synchronizes Navigator selection with the Puck canvas selection.
- Expands ancestor rows when a component is selected on the canvas.
- Supports search, expand/collapse, layer rename, multi-selection, drag-and-drop, context actions, copy, cut, paste, duplicate, delete, hide/show and lock/unlock.
- Clipboard state is held above the Puck plugin panel so it survives switching between Puck panels.
- Duplicate and paste recursively clone nested content and generate fresh component IDs.
- Moves are guarded against circular nesting and preserve legacy Section/Column zones.
- Locked layers cannot be cut, duplicated, deleted or moved. A locked row may still be used as a before/after insertion marker.
- Navigator rows support keyboard tree navigation and visible focus states.

### 4. Keyboard shortcuts

| Action | Windows / Linux | macOS |
|---|---|---|
| Save draft | Ctrl + S | Cmd + S |
| Open / close Navigator | Ctrl + I | Cmd + I |
| Select all layers | Ctrl + A | Cmd + A |
| Copy | Ctrl + C | Cmd + C |
| Cut | Ctrl + X | Cmd + X |
| Paste | Ctrl + V | Cmd + V |
| Duplicate | Ctrl + D | Cmd + D |
| Delete | Delete / Backspace | Delete / Backspace |
| Rename | F2 | F2 |
| Move layer up/down | Alt + ↑ / ↓ | Alt + ↑ / ↓ |
| Clear selection | Esc | Esc |
| Show shortcuts | Shift + ? | Shift + ? |

Shortcuts are paused while focus is inside an input, textarea, select, contenteditable element or textbox. Puck remains responsible for its own Save/Undo/Redo commands outside the Navigator-specific listener.

### 5. Existing behavior retained

- Existing DTC Product Funnel and starter templates.
- Legacy Section / Column and named DropZone structures.
- Modern Container Flexbox / Grid and nested slots.
- Responsive style values and advanced positioning.
- Draft saving, publish, preview, revisions and reusable sections.
- Independent page creation and dashboard auto-refresh.

## Validation performed in the packaging environment

- TypeScript/TSX syntax transpilation: 43 files parsed, zero syntax diagnostics.
- CSS parsing: passed (562 CSS rules parsed).
- Navigator data regression tests: passed for nested trees, counts, ancestor-selection normalization, deep copy/fresh IDs, legacy-zone moves, nested delete cleanup, circular-move guard and move-to-root.

A dependency-aware TypeScript check, ESLint run and complete Next.js production build were not run because this packaging environment does not contain the project's installed dependencies. Please run the local checks after extraction.

## Installation

1. Stop the development server with `Ctrl + C`.
2. Extract this ZIP directly into `C:\Users\n3mov\shopify-lander`.
3. Choose **Replace files in destination**.
4. Preserve `.env.local`, `.data`, `.git`, `node_modules`, `.next` and your local `package-lock.json`.
5. Run `npm install` only if your local lockfile still references the old `@measured/puck` package. The current `package.json` uses `@puckeditor/core` 0.24.2.
6. Run `npm run dev`.

The project ZIP deliberately omits `package-lock.json` to avoid overwriting the locally reconciled lockfile and omits local credentials, data, Git metadata, dependencies and generated Next.js output.
