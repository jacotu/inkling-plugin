# Inkling for Figma

Standalone GitHub-ready package for the `Inkling` Figma plugin.

This folder contains the plugin files that Figma can import directly:

- `manifest.json`
- `code.js`
- `ui.html`
- `icon.png`
- `fonts/`
- `community-thumbnails/`

## What It Does

Inkling helps with color matching and application workflows inside Figma:

- inspect the current selection color
- apply a matched color to selected layers
- create a paint style from the chosen match
- work with Pantone-oriented matching flows through the plugin UI

## Install In Figma

1. Open the Figma desktop app.
2. Go to `Plugins` -> `Development` -> `Import plugin from manifest...`
3. Select `manifest.json` from this folder.
4. Run `Inkling` from your development plugins list.

## Repository Notes

This package is prepared as a standalone plugin repository, separate from the larger Inkling workspace.

The files here are the distributable plugin bundle, so the plugin can be imported into Figma immediately from this repository.
