## Browser app structure

- `index.html` loads `css/main.css` and `js/main.js` as the browser entry points; the app uses native CSS and ES modules with no build step.
- `css/main.css` owns cascade order: shared tile-frame art, global styles, character and item selection, share/reference dialogs, shared item and character art, then mission selection.
- Shared tokens and layout stay in `css/styles.css`; reusable artwork mappings stay in shared CSS files until a specific feature owns them.
- Feature behavior and styling use matching `js/features/<feature>/` and `css/features/<feature>/` directories, including `character-selection`, `item-selection`, `mission-selection`, and `share-reference`.
- `js/main.js` loads the app controller before the mission picker. `js/app.js` owns shared UI state, rendering, and integration while importing character, item, and share/reference features; `js/core.js` and `js/data.js` remain shared logic and data.

## Sprite extraction

Use the command-line extractor to export PNGs for matching sprite descriptors from the Unity Bulk Export files. It requires Node.js and [ImageMagick](https://imagemagick.org/) (`magick` on `PATH`, or provide its executable with `--magick`). By default it searches both `references/Bulk Export/Assets/Resources/spritesheets` and the `ws_broncos` DLC sprites under `references/Bulk Export/Assets/BundledAssets/dlc`.

```sh
node scripts/extract-sprites.js "Frame_WeaponSlots_Evo_*"
```

The glob matches descriptor filenames or their `m_Name` values across both default sources. `*` matches any number of characters and `?` matches one character. Quote the glob so your shell passes it to the script unchanged. The command above exports matching sprites into `references/extracted/<atlas-name>/` as transparent PNGs. Base-game PathIDs `171`, `199`, `164`, `241`, and `129` are mapped by default to `AOS_UI_New.png`, `40K_UI_New.png`, `AOS_Items.png`, `40K_Items.png`, and `WS_Items.png`, respectively. Known DLC texture collections resolve against the `*_Broncos.png` atlases, including `W_Narthecium` to `40K_Items_Broncos.png`.

To extract every descriptor that references one of the configured atlases, use `--all-mapped` instead of a sprite-name glob:

```sh
node scripts/extract-sprites.js --all-mapped --output "references/extracted/all-mapped-atlases"
```

Useful options:

- `--source <dir>`: search a different directory recursively for sprite JSON and atlas images; this replaces both default search roots.
- `--output <dir>`: choose a different output root.
- `--atlas <file>`: use one atlas image for every match.
- `--atlas-map <map>`: add texture mappings in `PATH_ID=ATLAS.png` or `COLLECTION=ATLAS.png` form; comma-separate multiple entries, for example `--atlas-map "203=UI_VFX_New.png,204=UI.png"`.
- `--magick <command>`: specify the ImageMagick executable when it is not available as `magick` on `PATH`.
- `--force`: allow existing output PNGs to be overwritten. Without this option, extraction stops rather than overwriting files.
- `--help`: print command usage and all options.

For example, to write the matching sprites to a separate directory:

```sh
node scripts/extract-sprites.js "Frame_WeaponSlots_Evo_*" --output "references/extracted/my-frames"
```
