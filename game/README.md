# Build the adventure

This is the editable TypeScript, React and Three.js game. It includes the 3D and illustrated renderers, original tour, free play, activities, local progress, score playback and generic greeting. No hosted service, account, environment file or access key is required.

## Fresh start

Get the **entire public repository** and keep its top-level HTML and three `village-*.js` files. Run these commands from the repository root with Node.js 24 and npm.

```sh
cd game
npm ci
npm run dev
```

The first installation fetches packages from npm. Visit the loopback address printed by Vite. Stop with Ctrl+C. To play offline immediately, skip the installation and open the parent folder's HTML instead.

## Test and package

```sh
npm run verify
```

The verification command checks sensitive markers, runs the local game tests, type-checks and builds, then checks the packaged HTML. A successful build writes `game/portable/Christmas_Kingdom_Offline.html`. This rebuilt file stands alone. To test, copy it into an empty folder, disconnect and open it in a browser. The root game uses three sibling files and stays unchanged when you edit the source.

| Command in game/ | Purpose |
| --- | --- |
| `npm run assets` | Verify and expand 336 images and two recordings from the parent player |
| `npm test` | Exercise gameplay, camera, activities and scene timing |
| `npm run check:privacy` | Look for sensitive data patterns and unexpected paths |
| `npm run build` | Produce a single offline HTML and dependency notices |
| `npm run verify` | Run all checks and build in order |

## Where to make changes

| Area | Files under src/ |
| --- | --- |
| Boot and display | `main.tsx`, `UI.tsx`, `Stage.tsx` |
| Simulation and controls | `game.ts`, `controls.ts`, `interactions.ts` |
| Automatic tour | `santaTour.ts`, `tour.ts`, `opening.ts`, `kingdom.ts` |
| Village and fallback | `scene.ts`, `paintedWorld.ts`, `layout.ts` |
| Activities and progress | `activities.ts`, `challenges.ts`, `treasures.ts`, `expedition.ts` |
| Original tree finale, sleigh and skywriting | `celebration.ts`, `cast.ts`, `scene.ts`, `paintedWorld.ts` |
| Replay and letter delivery | `finale.ts`, `delivery.ts` |
| Music | `audio.ts`, `winterSound.ts`, `score.ts`, `winterBox.ts`, `soundtrack.ts` |
| Languages | `i18n.ts`, `lexicon.ts`, `localStory.ts` |

## Troubleshooting

- **Assets missing** — extract or clone the entire repository. Keep the HTML and three artwork tables in its root. The unpacker preserves edited assets. Move your edits out of the generated paths before restoring originals.
- **Development server unavailable** — check the version with `node --version` and use the exact loopback URL in the terminal. A file preview cannot run TypeScript.
- **Silent first frame** — start the tour or tap the volume control to allow audio playback.
- **Illustrated village** — a browser without WebGL 2 can still play. Try hardware acceleration in a current desktop browser to test the 3D path.

[Use and copying](../LICENSE.md) · [Reporting a problem](../SECURITY.md) · [Third-party notices](../THIRD_PARTY_NOTICES.txt)
