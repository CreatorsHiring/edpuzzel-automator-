# EdPuzzle Automator

EdPuzzle Automator is a Chrome extension designed to streamline EdPuzzle video playback for students. It accelerates video playback up to 4× and automatically handles YouTube ads inside EdPuzzle lessons, reducing repetitive waiting and allowing users to stay focused.

## Features

- Increases video playback speed up to 4× on EdPuzzle.
- Keeps videos playing even when the tab is not active.
- Detects EdPuzzle questions and pauses automation so the user can answer.
- Automatically skips YouTube ads embedded within EdPuzzle videos.
- Provides a popup interface to view playback status, current speed, and real-time progress.
- Works on EdPuzzle pages and YouTube iframe embeds.

## Installation
- First Download the zip folder of this repository after that extract the folder which is in the zip folder, then follow these instructions 
1. Open Chrome and go to `chrome://extensions`.
2. Enable `Developer mode` in the top-right corner.
3. Click `Load unpacked`.
4. Select the `edpuzzle-automator` folder.
5. The extension should appear as `EdPuzzle Automator` in the extensions list.

## Usage

1. Open an EdPuzzle lesson at `https://edpuzzle.com/*`.
2. Click the extension icon to open the popup.
3. Choose a playback speed: `1×`, `2×`, or `4×`.
4. Use the toggle button to pause or resume automation.
5. When a question appears, the extension will detect it and pause the automator so you can answer.

## Supported URLs

- `https://edpuzzle.com/*`
- `https://www.youtube.com/*`
- `https://www.youtube-nocookie.com/*`

## Permissions

The extension requests the following Chrome permissions:

- `scripting` — inject and execute scripts in the current tab.
- `storage` — save extension settings if needed.
- `notifications` — notify the user when an EdPuzzle question appears.
- `alarms` — keep the background service worker active.
- `tabs` — query and communicate with the active browser tab.

## How it works

- The `content.js` script runs on EdPuzzle pages and keeps the video playing by spoofing visibility, dispatching focus/mouse events, and enforcing the selected playback speed.
- The `yt-iframe.js` script runs in embedded YouTube frames and applies 4× playback speed while detecting and skipping ads.
- The background service worker and popup provide controls, status updates, and notification handling.

## Notes

- The extension is intended for use on EdPuzzle lessons to reduce idle waiting and accelerate content review.
- It is not a substitute for answering embedded questions; the extension detects questions and suspends automation while they are active.
- Some ad and video behavior may vary depending on YouTube and browser updates.

## License

This project does not include a license file in the repository. Add a `LICENSE` file if you want to specify terms of use.
