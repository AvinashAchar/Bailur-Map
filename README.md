# Bailur Drive

A 3D driving game set in a village inspired by Bailur (Karkala taluk). Drive, get out as Sheru the lion, walk, run, jump, finish trips and explore. Built with plain HTML, CSS and JavaScript on three.js.

## Run it

The game loads models, sounds and the intro video from the `assets/` folder, so the folder has to be served over http. Double-clicking `index.html` will not work (browsers block file loading from `file://`).

Pick one:

1. **Python** (any computer): open a terminal in this folder and run `python3 -m http.server 8000` (Windows: `start-server.bat`). Then open http://localhost:8000 in Chrome.
2. **VS Code**: install the "Live Server" extension, right click `index.html`, choose "Open with Live Server".
3. **On your phone**: run option 1, find your computer's IP address (for example 192.168.1.20) and open `http://192.168.1.20:8000` in the phone browser on the same Wi-Fi.
4. **Put it online**: upload the whole folder to Netlify Drop, GitHub Pages or any static host.

three.js is included in `js/lib/`, so the game itself needs no internet. Only the comic fonts are loaded from Google Fonts when online.

## Files

| Path | What it is |
|---|---|
| `index.html` | Page markup: HUD, main menu, settings, controls |
| `css/style.css` | All styles (HUD, comic menu, touch controls) |
| `js/main.js` | The whole game (world, car, Sheru, missions, sound, menu) |
| `js/lib/` | three.js r160 with GLTFLoader, BufferGeometryUtils and RoomEnvironment |
| `assets/car.glb`, `auto.glb`, `bus.glb`, `statue.glb` | Vehicle and statue models |
| `assets/lion.bin` | Sheru, baked from your `sheru.fbx` (mesh, area colours, skin weights) |
| `assets/intro.mp4` | The 36 second cinematic intro |
| `assets/voice_clips.json` | Kannada and Tulu voice clips (base64 mp3) |
| `assets/menu/*.jpg` | Pictures that slide in the main menu |
| `assets/lines_to_record.txt` | The dialogue lines, ready for real voice recordings |

## Where things are in `js/main.js`

| Line | Section |
|---|---|
| 20 | renderer |
| 37 | textures and batched geometry |
| 91 | signboards |
| 100 | sky |
| 109 | roads |
| 149 | ground and paddy fields |
| 157 | building kit |
| 196 | fuel stations and garage |
| 217 | temples and civic |
| 281 | more sacred places and the school |
| 316 | Parashurama Theme Park on Umikkal hill |
| 354 | the village |
| 463 | vehicles |
| 510 | player |
| 520 | Sheru the lion (rigged at load from baked mesh data) |
| 577 | on foot: Sheru gets out, walks and runs |
| 622 | main menu |
| 639 | missions and routing |
| 691 | input |
| 700 | camera views, drag to look around, wheel and settings |
| 767 | physics |
| 809 | map |
| 822 | loop |
| 924 | people |
| 1019 | sound |
| 1183 | fireworks over the park |
| 1235 | boot |

## Notes

- Place and shop names come from your notes and the layout is an approximation of the real Bailur. Tulu lines were written by me and should be checked by a Tulu speaker.
- Sheru has no textures yet. Colours are set by area in `assets/lion.bin`. Use the Sheru model only if you have the right to use it.
- Saved progress and settings are kept in the browser's localStorage.
