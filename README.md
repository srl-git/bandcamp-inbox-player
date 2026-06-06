# Bandcamp Inbox Player

A Google Apps Script web app that creates a single page of Bandcamp embedded players from your **Bandcamp new release emails** in Gmail. It works on desktop and mobile browsers.

## Screenshots

![Main view](assets/main-view.png)
![Settings modal](assets/settings-modal.png)
![Dark mode](assets/dark-mode.png)

## Important requirements

- This only works if you receive Bandcamp new release emails in your **Gmail** account.
- If your emails are not in English, open **Settings** in the app and update **Subject text contains** to match your email language.

## Privacy

- The script runs in your own Apps Script account.
- It reads your Gmail mailbox and fetches Bandcamp pages only to build player embeds.
- No personal data is sent to third-party services by this project.

## Deploy (Google Apps Script)

1. Open [script.new](https://script.new/) (or create a new Apps Script project from Google Drive).
2. Create/copy these files into the project:
   - [Code.gs](Code.gs)
   - [index.html](index.html)
   - [Styles.html](Styles.html)
3. Save the project.
4. Click **Deploy** → **New deployment**.
5. Select type: **Web app**.
6. Configure:
   - **Execute as:** Me
   - **Who has access:** Only myself
7. Click **Deploy** and authorize requested Gmail/UrlFetch permissions.
8. Open the web app URL.

## Usage

- Open the web app.
- Bookmark the web app URL for quick access (especially useful on mobile).
- Click the settings icon:
  - Update **Subject text contains** if needed (for your language).
  - Optional: toggle dark mode.
- Press **Save & Reload**.
- Scroll to load more releases.

## Known issues

- If Bandcamp changes email format/content, parsing may break until updated.
  - If this happens, please open an issue with sample details (no sensitive info).
- Bandcamp embeds currently do **not** auto-pause when another player starts.

## Contributing

Issues and PRs are welcome.