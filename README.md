# companion-module-hitomi-matchbox

A [Bitfocus Companion](https://bitfocus.io/companion) module for the Hitomi MatchBox test signal generator.

See [companion/HELP.md](./companion/HELP.md) for what it does and how to set it up.

## How it talks to the box

The MatchBox web page uses one CGI endpoint, and so does this module. All requests are `GET /cgi-bin/mbServerSide.ccgi?...`:

| What          | Query                                                                        |
| ------------- | ---------------------------------------------------------------------------- |
| Video control | `func=controlChange&name=videoGeneration&value=<value>&vControl=<control>`   |
| Audio control | `func=controlChange&name=<control>&value=<value>`                            |
| Recall preset | `func=preset&op=load&presetID=<0-7>`                                         |
| Store preset  | `func=preset&op=store&presetID=<0-7>`                                        |
| Rename preset | `func=controlChange&name=presetSetup&value=<name>&vControl=presetName$<0-7>` |
| Read a page   | `func=updateStatus&menuName=<video, audio, presets or genlock>&oldCount=0`   |
| Live status   | `func=statusPoll&menuName=genlock` (reference / lock text)                   |

The "read a page" reply is JavaScript the web page runs, with lines like
`document.getElementById('videoGeneration:vidPatternCh1').value = 1;` or
`document.getElementById('identGrpSel0$1').checked = true;`.
`src/api.js` pulls the control names and values out with a regex.

Control names:

- **Video** names end in the output number (`Ch1`…`Ch4`); ident lines add `$0`…`$3` (for example `vidIdentTextCh1$0`).
- **Audio** channels count from 0: Ch.01 is `toneSequence0`, `identText0`, `identGrpSel0`. Intros are `identIntro1`…`identIntro4`. Global: `audioIdents`, `toneLength`, `commonIntro`, `identStagger`, `toneLevel`.
- **Presets**: slot 0 is "Preset 1" on the web page.
- **Genlock**: settings `refSource` / `refFailMode` (0 Freerun, 1 Ref, 4 Ref (Frame), 2 SDI) come from the page state. The live status comes from `statusPoll` as `innerHTML` / `title` lines: `refOutputStatus` ("Locked to genlock source"), `refStatus` (module ref format), `refStatusFrame`, and `refCompatiblehover.title` ("Compatible source detected").

The System page lists a `restApi` licence on this box, so Hitomi may also offer a documented REST API. This module doesn't use it yet.

Seen in the web page script but not used yet: preset `download` / `upload` / `delete`, Restore Defaults (`presetLoad('factory')`), `statusPoll`, `listenForChange` (long-poll), `diags`, `diagsAudio`, `colourLut`, `logo`, `webcert`, `software`. The Output Format dropdown sends under an alias control name: `vidSelectAlias('videoGeneration','opFormat4K','opFormat3')`. The module sends `vControl=opFormat3` and reads the result back as `opFormat4K`. Captured from the web page and tested live on the MU-18 box (1080p59 → 1080i29 → 1080p59, HLG/2020 → SDR/709), reference stayed locked throughout.
HDR format and colour space are ordinary Video controls: `hdrConvTestHdrFormatCh<n>` (0 SDR, 1 HLG, 2 PQ) and `hdrConvTestColSpaceCh<n>` (1 709, 2 2020).

## Development

```
npm install
npm test          # runs the module code against a fake MatchBox
npm run package   # builds the .tgz to load into Companion
```

Code layout: `src/api.js` (HTTP), `src/choices.js` (value/label lists), `src/actions.js`, `src/feedbacks.js`, `src/variables.js`, `src/presets.js`, `src/main.js` (connection and polling).
