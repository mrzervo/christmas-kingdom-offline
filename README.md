# Christmas Kingdom · Symphony of Lights

Take a sleigh ride through a snow globe, step off to explore the village and open a Christmas letter. The adventure includes 24 stops, two studio tracks, three carols and the Little Worlds music box.

[![The snow globe and the Christmas Kingdom village. Open the trailer.](docs/Christmas-Kingdom.jpg)](https://github.com/mrzervo/christmas-kingdom-offline/raw/refs/heads/previews/01-Trailer.mp4)

**[Download the game ZIP](https://github.com/mrzervo/christmas-kingdom-offline/archive/refs/heads/main.zip)** · [Watch the trailer](https://github.com/mrzervo/christmas-kingdom-offline/raw/refs/heads/previews/01-Trailer.mp4) · [See all nine videos](docs/Previews.md) · [Player handbook](docs/Christmas-Kingdom-Guide.pdf)

**To play offline, download the game ZIP above or use Code → Download ZIP.** Extract the whole folder and open `Christmas_Kingdom_Offline.html`. No installation or internet connection is needed to play.

**[Build the game](game/README.md)** · [Agent instructions](AGENTS.md) · [Release notes](CHANGELOG.md) · [Security](SECURITY.md)

## At the Grand Tree

After the countdown, light travels up the tree to the star. Santa and his reindeer fly across it once as fireworks write “Merry Christmas” in gold. Choose **Replay the magic** from the final letter to watch again. In free play, move or look around to take back the camera. Choose **Continue playing** to return to the village.

## Start playing

1. Use **Code → Download ZIP** on this page. On mobile, try the desktop version of GitHub if the Code menu is hidden.
2. Extract the entire ZIP. Keep the three `village-*.js` artwork files next to the HTML. Open **Christmas_Kingdom_Offline.html** in a browser with JavaScript enabled. You can disconnect before opening it for the first time.
3. Select **A Walk with Santa** for the short greeting, **Full tour with Santa** for the complete journey or **Explore on foot** to roam freely. Choose **Take over** whenever you want to play, then **Resume tour** to rejoin Santa. A tap brings hidden controls back.

**Little Worlds — A Winter Night** starts when the snow globe is ready. Tap the music prompt if your browser asks for a gesture. Santa’s tour and walking mode start with **Carol of the Bells** by default.

**Craft your own Christmas letter** opens North Pole Post in a new tab. You can also start a letter after opening a greeting or finishing the tour. Only the online letter creator needs internet access. Your game stays open.

**View greeting** opens the letter right away. **Map** lets you choose a destination. In Settings, change the language, music, volume and motion preferences.

### Shake for snow

Shake your phone on the globe, during Santa’s tour or as you explore outside. A light shake lifts a few flakes. A stronger shake brings about fifteen seconds of heavier snow. On phones that require permission, tap **Enable shake** and allow motion. You can switch it off in **Sound & motion**. Reduced motion disables shake effects.

If the browser blocks motion in a local file, use **Shake** on the globe or **Map → Shake snow** in the village. Sensor readings stay on the device. The animation clears for the Grand Tree ending.

### Winter treasures

While exploring, tap the star counter and choose **Winter treasures**. Scroll through the eight clues and tap one to expand it. For an outdoor treasure, choose **Guide me there**. Find all eight to unlock the Aurora scarf in **Outfit**.

| Action | Touch | Keyboard and mouse |
| --- | --- | --- |
| Move | Use the thumbstick | WASD or arrow keys |
| Look around | Drag | Drag the mouse |
| Interact | Tap an object or its action button | Click an object or press E for the displayed action |
| Change camera | Tap View | V |
| Zoom | Pinch | + or − |

Walk up to an object to bring it within reach. In Orbit, drag to look around and move the thumbstick to turn your character as you walk. Pinch to zoom. In Follow, Orbit or Selfie, the action button still works when your character covers the object. At the bridge, **Ring the bell** rings it right away. **Play The midnight bells** starts the rhythm challenge. Ringing again during Santa’s flight lets you hear the bell while the flight continues.

The HTML opens directly. Optional desktop launchers are `Play-Christmas-Kingdom.bat` on Windows, `Start.command` on macOS and `sh start.sh` on Linux. If your device blocks a launcher, open the HTML directly without changing any security settings.

## See the kingdom

The automatic journey takes 6 minutes and 31 seconds. The [preview collection](https://github.com/mrzervo/christmas-kingdom-offline/tree/previews) includes the journey in five consecutive parts, a portrait edit, a gameplay walkthrough, setup guides and a music sampler. The online card demonstrations use a fictional letter. You can also [download the 40 screenshots](https://github.com/mrzervo/christmas-kingdom-offline/raw/refs/heads/previews/Gallery.zip).

The videos live on a separate branch so the game ZIP stays small. [Download all previews](https://github.com/mrzervo/christmas-kingdom-offline/archive/refs/heads/previews.zip) to watch offline.

## Run from source

The [game folder](game/) contains the editable React, TypeScript and Three.js adventure. Keep the whole repository together. The source build reads its artwork and songs from the shipped game. Developers need Node.js 24 and npm. Players can skip this section.

```sh
cd game
npm ci
npm run dev
```

Follow the printed local address. To check the game and produce a standalone HTML, stop the server with Ctrl+C and run `npm run verify`. No sign-in, key or hosted database is needed. The public code covers the adventure and the generic letter. The separate hosted creator, private invitations and management tools are excluded.

[Development guide](game/README.md) · [Use and copying](LICENSE.md) · [Contributing](CONTRIBUTING.md)

## Device tips

A current desktop browser is the easiest way to open the file. On phones and tablets, extract it first and choose a full browser if your device offers that option. File previews and some mobile browsers block local scripts. Try a desktop browser if you see a blank page or raw text. The illustrated village works when WebGL 2 is unavailable.

If sound is muted, tap the sound control after starting. To start fresh, try a new browser profile. Language, outfit and game progress can persist locally if your browser allows it. Moving the file, private browsing or clearing local data can reset progress.

## What travels with the game

The HTML contains the game and its music. Three local files hold the artwork. It runs without an account, installer, server or external downloads. It includes a general holiday greeting. Online card creation, private letters, shared links and administrator tools are separate.

## Verify the files

The folder includes a quick start, third-party notices and [SHA256SUMS](./SHA256SUMS) for the game and its supporting files. After extracting, run `sha256sum -c SHA256SUMS` on Linux or `shasum -a 256 -c SHA256SUMS` on macOS. On Windows, use `Get-FileHash .\Christmas_Kingdom_Offline.html -Algorithm SHA256` in PowerShell and compare the result with the HTML entry. Repeat for each artwork file if needed.
