# Brownie the Binzie Cat: Midnight Heist

Play as Brownie, a fluffy orange tabby inside a 3D reconstruction of his apartment, corridor, neighbors' flats (401 & 402), rooftop, lobby, courtyard, and street chai tapri.

## Features

- **Act 1 (Evening Chaos)** & **Act 2 (Midnight Heist)** plus **Free Apartment Sandbox**
- **Feline Chaos & Stealth**: Loaf on the laptop, knock crockery, bolt out the front door, climb fairy-light curtains, stalk & pounce pigeons, back-jump onto humans' shoulders, and collect shiny loot for your bedroom hoard
- **Multi-Floor World**: Flat 4B, Floor 4 Corridor, Flats 401 & 402, Sky Terrace, Building Rooftop, working Elevator, Ground Floor Lobby with Watchman Tiwari, Courtyard, Raju Chai Tapri, and Street Boulevard
- **Brownie Voice Studio**: Record or upload custom `.mp3` / `.wav` / `.m4a` cat vocal clips locally with procedural WebAudio synthesis fallback on static hosting

## Controls

- `WASD` / Arrow Keys: Move
- `Mouse Drag` / `J` & `L`: Orbit camera
- `Space`: Ledge-jump / Leap
- `C`: Crouch / Stalk / Edge peek
- `E`: Swat / Pounce / Back-jump / Sit / Interact
- `Q`: Meow
- `Shift`: Zoomies sprint
- `R`: Toggle Monsoon rain

## Local Development

```bash
bun install
bun run dev
# or with npm: npm install --legacy-peer-deps && npm run dev
```

Open `http://localhost:3000`.

## Releasing via GitHub

1. Create an empty repository on GitHub (for example, `brownie-the-binzie-cat`).
2. Push this initialized `main` branch and `v1.0.0` release tag:

```bash
git remote add origin https://github.com/<your-username>/<your-repo>.git
git push -u origin main --tags
```

3. In your GitHub repository, open **Settings → Pages**, set **Source** to **GitHub Actions**, and GitHub will automatically build and publish the live game on every push to `main` or `v*` tag.
