# King of the Hill

A cartoon 3D knockback brawl in the browser. Nobody takes damage: you win by being the last one
still standing on a floating island.

- **Nine islands:** Downtown, Dusty Gulch, Sakura Town, Frostbite Village (icy ground), Candy
  Kingdom (bouncy gumdrops), Pirate Cove, Neon Nights, Haunted Hollow and Moon Base (low gravity).
- **Seventeen weapons** parachute in at random, from the Rubber Chicken Launcher to the Piano
  Launcher. **The Slipper** falls exactly once a round and sends people further than anything else.
- **Solo or online:** host a game, share the five-character code or link, and up to ten people
  can play. NPCs fill the empty places.
- **Match options:** map, fighters, NPC difficulty (Easy to Insane), lives, rounds to win, knockback, weapon drops,
  the Slipper, and how soon the island starts to crumble.

## Play it

```sh
npm install
npm run dev
```

Then open the address it prints. You need a keyboard and mouse.

| Key | Does |
| --- | --- |
| WASD | Move |
| Mouse | Aim and fire |
| Space | Jump, and again in the air |
| Shift, Q or right-click | Dash |
| E | Swap for the weapon at your feet |
| Esc | Pause menu, mouse speed, volume |

## The online version

It is live at https://projectassembely.github.io/king-of-the-hill/.

`index.html` in the top folder is the finished game in one file, made by `npm run single`. Run
that and commit the result with every change, then push to `main` to publish it. The page to edit
is `src/index.html`.

## How online play works

There is no game server. The host's browser runs the round and the others connect straight to it
with WebRTC. The free public [PeerJS](https://peerjs.com/) service matches a code to the host.

- If the host closes the tab, the game ends for everyone.
- Some strict networks (offices, schools, some mobile providers) block direct connections. A paid
  or self-hosted TURN relay would fix that; it would be set where `new Peer(...)` is called in
  `src/net.ts`.
- Guests report their own position, so this is built for friends, not for ranked play.

## Working on it

```sh
npm test         # physics, weapons, and NPC-only rounds on every map
npm run build    # type-check and build into dist/
npm run single   # the whole game as one HTML file, index.html and single/king-of-the-hill.html
```

- `src/sim/` is the game itself, with no graphics: `physics.ts`, `weapons.ts` (all weapon numbers),
  `game.ts` (one round), `bots.ts`, `kit.ts` (building pieces) and `maps.ts`.
- `src/render/` draws it. `src/net.ts` and `src/mirror.ts` are online play. `src/ui.ts` is the menus.
- To add a map, add an entry in `maps.ts`. To add a weapon, add it in `weapons.ts` and give it a
  model in `render/models.ts`.

Fonts: Lilita One and Baloo 2, both under the SIL Open Font License.
