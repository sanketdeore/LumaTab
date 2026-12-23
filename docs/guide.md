# LumaTab user guide

[Installation and overview](../README.md)

## Update an existing installation

1. Export a backup from the dock gear → **Backup → Export**.
2. Copy the contents of the extracted LumaTab folder into your existing extension folder. Replace matching files and keep the folder path the same.
3. Click **Reload** on the extension card at `chrome://extensions`. Check for LumaTab 2.2.1. Your saved choices take priority over the new defaults.

To apply the bundled setup to an existing profile, use **Backup → Import** and choose `assets/lumatab-defaults.json` inside the extension folder. Import replaces your modes, apps, widgets, and settings. Notes and saved workspaces stay in place. LumaTab can also import BetterTab backups.

## Glass Studio

Open the sliders at the top right of a new tab and choose **Appearance**.

- **Light**, **Dark** and **System** set the appearance of the dock, search, toolbar, Settings and Studio. System follows the device. The moon button still dims the wallpaper separately.
- Pick **Pearl**, **Lagoon**, **Dusk** or **Graphite**. Move **Glass density** to make surfaces clearer or more opaque. **Glass blur** softens the scenery beneath them. Higher density helps on bright or busy backgrounds.
- **Liquid Glass clock** switches the large clock between glass and classic. Choose **Size & style** to adjust the edge, blur or opacity of the digits. New installations and unconfigured photos use glass. Existing saved clock styles stay with their wallpapers. To restore the small clock, open the Clock section in Settings.
- Select a photo or a live wallpaper directly in Studio. **Playback** opens video controls. Tint, density and interface theme are shared across modes. The wallpaper and clock can differ between modes.
- **Reduce transparency** makes the main controls and the clock opaque. **Low power mode** also pauses live scenes and disables the moving highlights. The device’s reduced-motion setting keeps the glass while stopping decorative movement. Individual widgets retain their chosen background style.
- **Reset style** restores Studio’s appearance preferences. Clock size and style have a separate reset under **Settings → Clock**.
- Use the arrow keys to switch between Apps and Widgets in the add menu or to select an option in Settings. Press Escape to close a panel.

## Other controls

Open the gear in the dock. Advanced settings are available from the switch at the top of the panel.

- **Live wallpaper** offers Aurora, Afterglow and Silk. Pick a scene to play it, or choose a local MP4 or WebM. The three included animations are 12-second, 1600 × 900 H.264 loops at 24 frames per second. Adjust speed from 0.5× to 2× or pause on a frame. Videos play silently and pause in background tabs. Check Low power mode in Glass Studio or Reduce Motion in macOS if playback is paused.
- **Use photo** restores your still wallpaper. Click the saved filename to play your video again. Each mode remembers one uploaded file. Choosing another file replaces the saved copy. Remove deletes only the copy in LumaTab. Keep the original video for backups.
- **Clock → Liquid Glass** adds a translucent finish. Adjust Glass blur from 0 to 30 px, Glass edge from 0 to 4 px and Glass opacity from 10 to 90%. Choose **Size units → Pixels** for a 60–480 px font size. The clock fits smaller windows by capping the rendered size. Auto scales with the screen. Turn on **In front of scenery** to show all the digits above a photo cutout. The large clock keeps these preferences with the current photo and mode, including while playing a live wallpaper.
- **App bar & list** lets you choose Bar or Drawer, change the bar size and show 3–16 icons. Use **Arrange apps** to move them up or down in the current mode. The Add apps section switches between Grid and List and lets you adjust the icon size and spacing. In the + menu you can also search the selected picks, change layouts and resize icons from 28 to 76 px.

The extension keeps all 47 offline app logos and your custom app images still take priority. Attribution is in [the icon credits](../assets/brands/NOTICE.txt). Weather uses a manually selected city. No device location permission is required. To hide Chrome’s bottom bar, right-click it and select **Hide footer on new tab page**.

## Quick tour

The sliders at the top right open Glass Studio. The dock gear still opens the full settings panel.

| Control | What it does |
| --- | --- |
| Appearance | Pick a wallpaper, change the tint, clock face, blur or shade, and toggle parallax or dock zoom. |
| Choose video | Keep a muted MP4 or WebM locally for this mode. H.264 MP4 is a good first choice. Use photo to pause the wallpaper and keep the video available. Reduced motion or low power mode pauses it. |
| Focus | Choose 5, 15, 25 or 50 minutes. Give the task a name and start, pause, resume or reset. The timer uses the local clock across new tabs. Audio remains in the tab where you started it. There is no system alarm after closing the tab. |
| Tabs | Enter a workspace name and choose Save tabs. Review the page list, untick anything private and save. Restore opens only URLs missing from this window. This saves web addresses and titles, not form entries, scroll positions or login sessions. |
| Privacy | Grant optional permissions individually. For Gmail, enable access here before adding the widget. Refresh any already open streaming page after enabling that service. |
| Plus → Widgets | Choose Countdown for exams or Habit tracker for daily goals. Edit titles directly. Tap a day to record or undo a check-in. Right-click any widget for its menu. |
| Option + K | Search for actions, apps, modes and wallpapers. Use the arrow keys, Return and Escape. The sparkles button opens the same menu. |
| Option + Z | Show the wallpaper and clock. Press Escape to return. |
| / | Search the web and your shortcuts. Pick a provider in the expanded search bar. |

On Windows and Linux use Alt instead of Option. Click the new-tab page first if Chrome has focused the address bar. Some browser shortcuts may take priority.

## Data and access

LumaTab stores your setup in this browser profile. It starts without required website host permissions. Optional HTTPS hosts are declared so you can grant access to individual services, including your own Jira or GitLab site. Chrome may grant access at the domain level even for a feature that only runs on specific paths. Only enable services you intend to use.

- Streaming integrations use optional scripting permission to register the selected site's playback adapter. Turning off a service in Privacy clears its saved progress and artwork. Hiding the row only changes the layout.
- Saving and restoring a workspace needs optional tab access. These URLs may include private query parameters. Delete saved sets you no longer need. Switching the permission off leaves previously saved sets on this device.
- Online icons are optional. Built-in shortcuts include local artwork. Other links use initials when lookups are disabled. You can supply your own icon.
- Weather, searches, optional icon lookup, linked widgets and the optional depth model download use network services. AI search opens the chosen provider's website. Gmail uses your signed-in inbox feed to obtain the account address. Other integrations may require credentials or their own settings. For Jira or self-hosted GitLab, allow only the specific service address you use.
- Backups include apps, modes, widget data, notes and visual style. Video files, photo wallpapers, focus sessions, workspaces, access permissions, watch records, sign-in tokens and private calendar feed addresses stay out of the regular backup. Keep the original media if you want to reinstall.
- This is an unpacked custom build. Online services, playback and sign-in behavior can change. Test with a separate Chrome profile if you prefer.
