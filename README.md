# companion-module-hitomi-matchbox

A [Bitfocus Companion](https://bitfocus.io/companion) module for the Hitomi MatchBox test signal generator.

See [companion/HELP.md](./companion/HELP.md) for what it does and how to set it up.

## How it talks to the box

The MatchBox web page uses one CGI endpoint, and so does this module:

| What                  | Request                                                                                                   |
| --------------------- | --------------------------------------------------------------------------------------------------------- |
| Change a control      | `GET /cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=<value>&vControl=<control>` |
| Read Video page state | `GET /cgi-bin/mbServerSide.ccgi?func=updateStatus&menuName=video&oldCount=0`                              |

The state reply is JavaScript the web page runs, with lines like
`document.getElementById('videoGeneration:vidPatternCh1').value = 1;`.
`src/api.js` pulls the control names and values out with a regex.

Control names end in the output number (`Ch1`…`Ch4`), and ident lines add `$0`…`$3` (for example `vidIdentTextCh1$0`).

Other functions seen in the web page script, not used yet: `preset` (ops `load`, `store`, `download`, `upload`, `delete`), `statusPoll`, `listenForChange` (long-poll), `diags`, `diagsAudio`, `colourLut`, `logo`, `webcert`, `software`.

## Development

```
npm install
npm test          # runs the module code against a fake MatchBox
npm run package   # builds the .tgz to load into Companion
```

Code layout: `src/api.js` (HTTP), `src/choices.js` (value/label lists), `src/actions.js`, `src/feedbacks.js`, `src/variables.js`, `src/presets.js`, `src/main.js` (connection and polling).
