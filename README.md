<p align="center">
  <img src="assets/logo.png" width="104" height="104" alt="LumaTab blue glass icon">
</p>

<h1 align="center">LumaTab</h1>

<p align="center">A customizable new tab for Chrome with a Liquid Glass clock, a shortcut dock and separate Chill and Work layouts.</p>

<p align="center"><strong>2.2.1</strong> · Manifest V3 · No build step</p>

## Install

1. Choose **Code → Download ZIP** on GitHub, or clone this repository.
2. Extract the ZIP to a folder you can keep in place. If you cloned the project, use the repository folder.
3. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder containing [manifest.json](manifest.json).
5. Open a new tab. If another extension takes over the new tab page, disable it and try again.

## Choose a layout

| Mode | Wallpaper | Clock | Shortcuts and widgets |
| --- | --- | --- | --- |
| Chill | Glen | 232 px | YouTube, Spotify, Instagram and Pinterest |
| Work | Mist | 217 px | Work apps, an AI shortcuts folder and a New York clock |

Use the switch at the top left to change modes. The clock settings follow the wallpaper in each mode.

- **Clock** — Open the dock gear and select **Clock → Size units**. Choose **Pixels** for a fixed size or **Auto** for a responsive scale. Adjust the glass edge, blur and opacity separately.
- **Appearance** — Open **Glass Studio** at the top right to change the tint, wallpaper, motion or transparency. Three local video loops are included.
- **Focus and workspaces** — Start a focus session, add widgets or save a group of tabs. Press **Option + K** on macOS or **Alt + K** on Windows and Linux to open commands.
- **Weather** — Weather starts off. Choose a city in **Settings → Weather** and enable the display.

The [user guide](docs/guide.md) covers keyboard shortcuts, updates, backups and permissions.

## Data and permissions

Settings are stored in the current browser profile. The default setup includes no saved weather location, notes, login credentials or private backup. Weather sends the selected city's coordinates to Open-Meteo when enabled. Online searches, service integrations, optional icon lookups and the optional depth model download use network services.

Keep exported backup files private. They can contain notes, custom shortcuts, widget data and a selected weather city. To restore your own setup, use **Settings → Backup → Import**. This replaces the corresponding local settings.

## Development

Load the project directly in Chrome. After editing the files, use **Reload** on the extension card and open a fresh tab.

Run the test suite with Node.js 22.12 or later. No dependency installation is needed.

```sh
npm test
```

| File | Purpose |
| --- | --- |
| [manifest.json](manifest.json) | Extension entry points, icons and permissions |
| [newtab.html](newtab.html) and [js/app.js](js/app.js) | New tab layout, settings and mode changes |
| [glass.css](glass.css) and [js/appearance.js](js/appearance.js) | Glass styling, clock and app picker |
| [assets/lumatab-defaults.json](assets/lumatab-defaults.json) | First-run settings and reset presets |
| [assets/brands/icons.json](assets/brands/icons.json) | All 47 offline shortcut icons |
| [tests/glass.test.mjs](tests/glass.test.mjs) | Tests for assets, preferences, permissions and controls |

To edit the shortcut artwork, run `npm run icons:unpack` once. Edit the PNG or SVG files in `.work/icons/`, run `npm run icons:pack`, then run `npm test`. The extension reads the bundled catalog directly.

## Credits and licenses

LumaTab is an independent edition based on [BetterTab 1.0.1 by Rahul Codes](https://github.com/rahul-codes-insta/better-tab/tree/v1.0.1). The [original MIT license](LICENSE) is included.

- [Shortcut artwork and attribution](assets/brands/NOTICE.txt) · [Apache 2.0 license](assets/brands/LICENSE.txt)
- [ONNX Runtime Web](vendor/ort/NOTICE.txt) · [MIT license](vendor/ort/LICENSE.txt)
- Inter and Oswald · [SIL Open Font License](assets/fonts/OFL.txt)

The rounded clock uses custom BetterTab Liquid numerals. Website names and logos belong to their respective owners.
