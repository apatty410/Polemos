# Polemos

An arcade platformer for practicing ancient Greek declensions, verb paradigms, and Italian Athenaze vocabulary, set in the Peloponnesian War.

## Put it online with GitHub Pages (about 20 minutes, no command line)

1. Make a free account at github.com and sign in.
2. Click the **+** at the top right, then **New repository**. Name it `polemos`, set it to **Public**, and click **Create repository**.
3. On the new repository's page, click **uploading an existing file**.
4. Unzip `polemos.zip` on your computer. Open the `polemos` folder, select everything inside it (the `css`, `fonts`, `icons`, and `js` folders plus `index.html`, `manifest.webmanifest`, `sw.js`, and this README), and drag it all into the upload box. Click **Commit changes**.
5. Go to **Settings**, then **Pages** in the left sidebar. Under **Branch**, choose `main` and `/ (root)`, then click **Save**.
6. Wait a minute or two and refresh that page. It will show your address, which looks like `https://yourname.github.io/polemos/`.

Anyone with that address can play. Each player's progress is saved separately on their own device.

## Install it like an app

- **Chrome or Edge on a computer:** open the game, then click the install icon at the right end of the address bar.
- **iPhone or iPad (Safari):** tap Share, then **Add to Home Screen**.
- **Android (Chrome):** open the menu, then **Add to Home screen** or **Install app**.

Once installed, it works offline.

## Updating the game later

1. Upload the changed files to the repository the same way, replacing the old ones.
2. Open `sw.js` on GitHub, click the pencil icon, and change `polemos-v1` to `polemos-v2` (then v3, and so on). Commit the change.

Step 2 matters. Without it, installed copies keep showing the old version. Saved progress is not affected by updates.

## Playing without hosting

You can also double-click `index.html` in the unzipped folder to play in your browser. Progress saves in Chrome, Edge, and Firefox. It will not install as an app this way.

## Saves

Progress saves automatically in the browser you play in. To back it up or move it to another device, use **Settings > Export save**, then **Import save** on the other device. Clearing your browser's site data erases the save, so export now and then.

## Controls

- Move: arrow keys or A / D
- Jump: Space, W, or Up
- Throw spear (from level 2): J or F
- Pause: Esc or P
- On phones and tablets, on-screen buttons appear.

## Typing Greek

Type Latin letters in Beta Code and they turn into Greek: `a)/` gives ἄ, `h=|` gives ῇ, and final sigma is automatic. You can also tap the accent buttons or use a Greek keyboard.

## Credits

Fonts: GFS Didot (Greek Font Society) and Press Start 2P (CodeMan38), both under the SIL Open Font License; license files are in `fonts/`. The vocabulary comes from the user's Italian Athenaze list.
