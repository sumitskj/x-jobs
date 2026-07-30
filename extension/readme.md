# Job Inbox — local Chrome extension

This extension can scan the posts currently rendered in your X feed and scroll the feed while the **Start auto-collector** control is active. Use this only if you have X's written permission to automate collection. It does not bypass login, use hidden endpoints, or evade rate limits.

## Install

1. Open `chrome://extensions` in Chrome and turn on **Developer mode**.
2. Click **Load unpacked** and choose this `job-inbox-extension` folder.
3. Open X in a tab and click **Start auto-collector** in the extension. Keep that tab open; click **Stop auto-collector** at any time. The extension moves through the visible feed, classifies posts locally, and stores only posts with a hiring signal.
4. Alternatively, select a post's text and click **Save selected post**. You can also use `Cmd+Shift+J` on macOS or `Ctrl+Shift+J` elsewhere.
5. Use **Export CSV** to download your saved jobs.

All records live in Chrome's local extension storage. The extension makes no network requests and sends no data anywhere.