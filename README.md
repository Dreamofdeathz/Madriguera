<img src="icons/logo.svg" width="112" alt="Rabbit asleep inside a crescent moon">

# Madriguera

**English** | [Español](README.es.md)

A private, cozy new tab for Chromium-based browsers, in the spirit of Arch Linux desktops and r/unixporn, themed with Catppuccin Mocha. *Madriguera* is Spanish for "burrow".

by **@dreamofdeathz**

https://github.com/user-attachments/assets/6e3ad071-9c77-40fe-9563-4a97831e56f6

![Madriguera with a lavender accent over a city at night](docs/screenshot.jpg)

## Features

- **Clock and screensaver.** After 5 idle minutes, only the clock stays over your wallpaper.
- **Search.** DuckDuckGo, Brave Search, Startpage, Mojeek, Qwant, your own SearXNG instance, or any engine you add.
- **Bookmarks.** Your browser bookmarks, which you can hide, reorder, rename or give new icons without changing the originals.
- **Music.** Plays your local files, even when you switch tabs, or controls your YouTube Music tab.
- **Weather.** Powered by Open-Meteo. Off by default.
- **Pomodoro.** Notifies you even if you close the tab.
- **Wallpapers.** Your own photos and videos, fixed or rotating.
- **14 accent colors.** They tint album covers too.
- **English and Spanish.** Follows your browser, or choose one in the settings.

| | |
|---|---|
| ![Peach accent over a Japanese street and Mount Fuji](docs/screenshot-fuji.jpg) | ![Screensaver with a large clock](docs/screensaver.jpg) |

## Install

1. Click **Code**, then **Download ZIP**.
2. Unzip it into a folder you won't delete.
3. Open `brave://extensions` or `chrome://extensions` and turn on **Developer mode**.
4. Click **Load unpacked** and choose the folder that contains `manifest.json`.
5. Open a new tab. If your browser asks, keep the change.

Requires Chromium 116 or later. It should work in other Chromium-based browsers, although Vivaldi and Opera handle the new tab page in their own way.

### Update

Copy the new files over the old ones and click the reload button on the extensions page. Don't remove the extension: that would delete your settings, wallpapers and music.

### YouTube Music

In the music panel choose **YouTube Music**, click **Connect** and accept the permission. Music plays in its own tab, which must stay open. Press play once inside that tab so your browser allows sound.

## Shortcuts

| Shortcut | Action |
|---|---|
| `!d` `!b` `!s` `!m` `!q` `!x` before your search | Use DuckDuckGo, Brave, Startpage, Mojeek, Qwant or SearXNG once |
| `Alt` + `↑` / `↓` in the search box | Change engine |
| `Ctrl` + `Enter` | Open the result in another tab |

## Privacy

Settings, wallpapers, songs and bookmarks are stored in your browser. There are no accounts, no analytics and no external code.

| Connection | When it happens | What it receives |
|---|---|---|
| `api.open-meteo.com` | Only if you turn on the weather, once an hour at most | Your IP and coordinates rounded to about 11 km |
| Your YouTube Music tab | Only if you connect it | The same as when you use it without the extension |

The security policy in `manifest.json` prevents the page from connecting to any other server. When you search or open a site, that site gets your visit as usual.

### Permissions

| Permission | Why |
|---|---|
| `bookmarks` | Read your bookmarks; it never changes them |
| `favicon` | Show icons your browser already has stored |
| `storage`, `unlimitedStorage` | Keep settings, wallpapers and music on your computer |
| `offscreen` | Keep music playing when you switch tabs |
| `alarms`, `notifications` | Pomodoro alerts |
| `scripting` and access to `music.youtube.com` | Control YouTube Music. Access to the site is optional |

## Development

Plain JavaScript, HTML and CSS, with no dependencies and no build step. Edit the files and reload the extension.

UI strings are written in Spanish in the code, and their English versions live in `js/i18n.js`.

## Support the project

Madriguera is free. If you like it, you can support it with a donation:

**Monero (XMR)**

```
49LuJ26kzRfg3AgWE7q4ZWCUMuzDhYuNUYHdWjwyUEcXXwLUKMfkSJD1in82sLPxj51kxSVNt64LxJ15iCcxPdqi8aqy7Fv
```

**Bitcoin (BTC)**

```
bc1qn2as3hgqsdpjezt82ms04umr7ghk4wx87tvd04
```

## License and credits

The code is released under the [MIT](LICENSE) license. These resources have their own:

- Wallpaper photos by [Gregoire Jeanneau](https://unsplash.com/photos/5aN_QNPSIdA) and [Runda Choo](https://unsplash.com/photos/80X5zicF420), under the [Unsplash license](https://unsplash.com/license).
- [JetBrains Mono](https://www.jetbrains.com/lp/mono/) typeface, under the [OFL](fonts/OFL.txt) license.
- [Catppuccin](https://catppuccin.com/) Mocha palette.
- Weather data by [Open-Meteo](https://open-meteo.com/), under CC BY 4.0.

Independent project, not affiliated with Brave, Google or YouTube.
