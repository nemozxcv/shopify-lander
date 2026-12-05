# Shopify Lander Hub — Visual Editor Workspace Redesign

## Included in this update

- Reworked the editor toolbar styling to match the Emerald + Graphite dashboard identity.
- Reorganized the selected-component inspector into native **Content**, **Style**, and **Advanced** tabs.
- Kept the existing component field definitions and saved page JSON intact; the tabs change presentation only.
- Restyled the Puck left component panel, right inspector, selected layers, fields, buttons, and canvas surface.
- Converted the Reusable Sections, Navigator, Brand Kit, and Revision History panels from dark utility surfaces to consistent light workspace cards.
- Preserved existing actions for save, publish, preview, view live, navigation, reusable sections, Brand Kit, and revision restoration.
- Preserved the existing component registry and nested-zone template compatibility.

## Puck dependency migration

The inspector tabs use Puck's native `renderFields`, `FieldTab`, and `FieldGroup` APIs. These are available in Puck 0.24.

The package was moved from the old `@measured/puck` package name to `@puckeditor/core` version `0.24.2`. The import paths in source files and the stylesheet import were updated accordingly.

The project `package-lock.json` in this archive may still contain the previous Puck package resolution because package installation was unavailable in the build environment. **Run `npm install` once after extracting this update**. This will install `@puckeditor/core` and reconcile `package-lock.json` with `package.json`. Do not use `npm ci` before running `npm install` for this migration.

## Installation

1. Stop the current development server with `Ctrl + C` in the terminal running `next dev`.
2. Extract the complete ZIP into your existing `C:\Users\n3mov\shopify-lander` folder.
3. Choose **Replace files in destination**.
4. Keep your local `.env.local`, `.data`, `.git`, and `node_modules` folders.
5. In the project terminal, run:

   ```powershell
   npm install
   ```

6. Start the application:

   ```powershell
   npm run dev
   ```

7. Open the DTC Product Funnel editor and select a component. The right inspector should show **Content**, **Style**, and **Advanced** tabs.

If a previous Next.js server is already running, do not start another one. Stop the existing process first, then run the commands above.

## Local-only files excluded from the ZIP

- `.env.local`
- `.data`
- `.git`
- `node_modules`
- `.next`

These are deliberately excluded so local credentials, data, Git history, and installed binaries are not overwritten.

## Validation performed in the packaging environment

- TypeScript source check passed using a temporary type-only compatibility declaration for the not-installed Puck 0.24 package.
- ESLint passed for the modified editor and Puck configuration files.
- PostCSS parsed `src/app/globals.css` successfully.
- A production Next.js build was not verified because dependency installation did not complete in the packaging environment. The real Puck 0.24 dependency must be installed locally with `npm install` before final build verification.
