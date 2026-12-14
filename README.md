# TRACE/84

**Every measurement leaves a trace.**

An interactive BB84 lab for Quantum-Learn-A-Thon 2026, Track 03.

## Start here

Extract the archive and double-click **TRACE84.html** in a modern browser. The single-file player includes its fonts, scripts and styles. It does not require an installer, a network connection or a development server. Chrome and Edge are good choices. If an institution blocks scripts in local files, use the local server below.

## First visit

Open **BB84 Laboratory** and choose **Try guided example**. This starts a fresh demonstration with seed LIGHT-102. Alice sends 64 randomly encoded bits. Bob uses the same basis at 30 positions, and 6 of those bits become public tests. The 24 remaining bits are enough for three printable ASCII characters.

Select any column under **Which photons made the key?** for a specific explanation. Use **Same photons** to switch Eve on. The trial reuses the same inputs, receiver bases and sample. The highlighted differences are calculated from the actual measurements. In this selected example, Eve changes two test bits and one remaining bit. One changed bit turns CAT into CAP. In another run, an attack can be missed or leave the message intact.

**Decode message** jumps to a paired preview. Change the text to HI to see why a mismatch after the first 16 bits leaves a two-letter message untouched. Expand the letter table to trace the XOR operation. This preview deliberately demonstrates using unverified keys even after an abort. In reality an aborted key must be discarded. BB84 shares key material and the message step is a separate illustration.

## A short demo

1. In **Discover**, switch Eve on. Watch the incoming photon reach the measurement apparatus and the orange replacement continue to Bob. This introduction deliberately illustrates a wrong-basis interception.
2. In **Photon Explorer**, prepare bit 0 in the + basis. Try a + detector, then a × detector. Use **Fresh photon** between trials. Each click of **Measure photon** reads a new preparation once.
3. In **BB84 Laboratory**, keep 64 photons, a 20% sample and an 11% teaching threshold. Enter the seed `TRACE84` and run without Eve. Drag the scene to orbit, use +/− to zoom, or click Alice, Bob or the interception point. Pause and step through the timeline.
4. Open **Security Analysis** and select **Compare runs**. The same seed gives 37 sifted positions and 7 publicly tested bits in both trials. In this example the direct path gives 0 errors and full interception gives 1 error, or 14.29%. Both exclude all 7 public bits. A different seed will generally give different results.
5. Turn Eve on and adjust coverage in **Security Analysis**. This recalculates both the observation and the prediction with the same random inputs. Use **Fresh run** for a different batch. Return to the lab, filter errors and select **View path** on an expanded row. Compare the strings or export the entire simulation as CSV.
6. Finish with **Learn & Challenge**. The eight lessons include optional deeper explanations. The challenge scores the first answer to each of five questions.

## What the experiment means

This is an ideal single-photon, zero-noise teaching model. The optical view is a schematic. The thin circular indicator shows the polarization axis viewed end-on. The moving pulse identifies one photon. The scene follows one actual record from the batch, favoring a disturbed example when one exists. The trace lets you replay any other record. This visual selection never changes the statistical sample.

Alice randomly prepares H (0) or V (1) in +, or D (0) or A (1) in ×. Bob chooses independently. Measurement in the same basis preserves the encoded bit. In the other basis a fresh random draw chooses between the two orthogonal outcomes with equal probability. Eve measures and prepares a new photon in the resulting state. Her coverage is an independent interception probability per photon, so the realized fraction may vary.

Each experiment uses a seeded educational pseudorandom generator. The engine consumes a fixed number of draws per photon so the no-attack and attack trials share Alice's inputs, Bob's bases and the public sample. A blank seed generates a new seed on each run. Replay keeps the existing data. Restart clears the run. Changing lab settings clears stale results. Analysis coverage changes keep the current seed for comparison.

Only matching bases survive. The sample size is the nearest whole number of sifted bits to the selected percentage. A partial Fisher–Yates shuffle samples positions without replacement. Every disclosed position is excluded from candidate strings. No test bits means no QBER or decision. Disclosing every sifted bit leaves no candidate. The abort rule uses the unrounded observed rate strictly above the selected teaching threshold. Small samples are unreliable, even when no errors are observed.

The trace, CSV and candidate comparisons are privileged teaching views. Alice and Bob publicly compare bases and only the sampled bit values over an authenticated classical channel. The measured QBER uses only those sampled bits. In random-basis intercept and resend, Eve picks the wrong basis half the time and Bob then has a half chance of an error at a sifted position. The predicted mean is therefore one quarter of the interception fraction. See the [IFIP analysis of partial intercept and resend](https://dl.ifip.org/db/conf/ondm/ondm2023/1570879964.pdf) and [BB84 protocol notes](https://qm.qft.org/quantum-information/bb84/).

**Never use any output for cryptography.** There is no physical light source, device noise, loss, side-channel model, finite-key security proof, actual authentication, error correction, verification or privacy amplification. A passing sample is not proof of secrecy. The 11% default is a teaching choice.

## Development

Use Node.js 22 or later and npm. In this folder, run the following commands.

```sh
npm ci
npm test
npm run build
npm start
```

Open [the local server](http://127.0.0.1:4184/). Stop it with Ctrl+C. The server binds to the loopback address. Set the PORT environment variable to use a different local port. After edits, rebuild and refresh. The front end has no backend or account dependency. All session data is held in memory. Reloading resets experiments and quiz scores.

Run `npm run test:browser` after building to exercise the offline player using Playwright Core and installed Chrome. Set CHROME_PATH if your Chrome executable is in a nonstandard location. APP_URL optionally targets a hosted build. The browser test exercises copy actions and therefore changes clipboard contents. Production use does not require any testing tools.

## Files

- `TRACE84.html` is the complete offline player.
- `dist/` contains the static hosting build and third-party license notices. Deploy the entire directory together.
- `src/main.tsx`, `src/ui.tsx` and `src/style.css` provide navigation, shared controls and styling.
- `src/quantum.ts` contains the pure state transitions, seeded generator, simulation, sampling and CSV export.
- `src/useRun.ts` controls the timeline, replay and paired experiments.
- `src/Scene.tsx`, `src/sceneTypes.ts` and `src/optics.ts` implement the lazy Three.js renderer, camera controls and Canvas fallback.
- `src/Lab.tsx` contains the laboratory, trace, candidate strings and analysis.
- `src/Story.tsx` and `src/message.ts` present the bit map, key comparisons and the separate XOR message experiment.
- `src/Education.tsx` contains the explorer, guide, glossary and challenge.
- `test/` contains deterministic engine tests and production browser checks.
- `build.mjs`, `serve.mjs`, `package.json`, `package-lock.json` and `tsconfig.json` support development and reproducible builds.

The client uses React, TypeScript, Three.js, Lucide and esbuild. The renderer creates its models procedurally. WebGL 2 allows camera rotation. The 2D fallback supports schematic playback, inspection via labels and zoom without 3D rotation. Reduced-motion mode starts ambient animations paused. Browser policies may limit fullscreen or clipboard access.

The brief referenced [Anime.js](https://animejs.com/) and [Hadamard](https://www.hadamard.app/quantum-qkd) for design inspiration. This project uses its own interface, geometry, interactions and simulation code.
