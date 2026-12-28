# Powder connection test

`index.html` is one static page without a server of its own. It connects two browsers directly and measures how fast and how reliable the line is, as a first step towards network multiplayer. Host it over HTTPS, for example on GitHub Pages, and open it on two devices.

There are two ways to connect:

- **Room name and password.** Uses Trystero 0.27. Public Nostr relays introduce the two browsers.
- **Invite link and answer code.** The players pass two codes by hand, no relay is involved.

Both ways ask public STUN servers for the device's own address. Some pairs of networks refuse a direct connection.

To rebuild: `npm install`, then `npm run build` writes `out/index.html`. `npm test` connects two browsers through a local relay (run `npx playwright install chromium` once before).
