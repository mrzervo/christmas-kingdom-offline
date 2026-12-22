# Working on Christmas Kingdom

This checkout contains the playable adventure, its editable source and player guides. Use the existing local game. No cloud account or secret is needed.

## Start here

1. Read `README.md` and `game/README.md`. Review `git status --short` and preserve local work.
2. To play, open `Christmas_Kingdom_Offline.html` with all three village files beside it. Do not run an installer.
3. To develop, use Node.js 24. From `game/` run `npm ci`, then `npm run dev`. Open the printed loopback URL. Use `npm run verify` before handing off.
4. The project includes only the game. Keep external services, trackers, customer files, private messages, credentials, device exports, environment files and production configuration out of this repository.

## Preserve the experience

- Keep the original camera path, transitions and timing across all 24 stops. A normal run lasts 391 seconds on the director clock. Retain automatic play, Take over and Resume tour. Do not regenerate the reference camera hashes merely to pass a test.
- Check landscape, portrait, touch controls, reduced motion, sound after a gesture, a generic greeting and the illustrated fallback.
- Use test data that has been invented for the demonstration. Load no real letters, sign-in details, invitation addresses, photos or recordings supplied by players.
- The distributable includes the artwork and two studio recordings. `game/tools/assets.mjs` reads static data and verifies the original bytes. Do not evaluate downloaded scripts to unpack media. Keep the generated assets, build folders and node_modules out of Git.

## Before a release

Verify a clean checkout with `npm run verify` in `game/`. Open the rebuilt single HTML in a fresh offline browser. Test the packaged folder separately. Compare checksums, inspect the staged file names, text, screenshots, metadata and binary assets, and review the Git history before publishing. Do not add unreviewed generated files or make a paid change. Keep the licence notice and dependency credits. A gameplay change needs a fresh tested package and a release note. Update the public guides to match it.
