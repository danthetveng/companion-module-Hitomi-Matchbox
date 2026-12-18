## Hitomi MatchBox

Controls a Hitomi MatchBox generator through the same HTTP calls its web page uses. No login is needed.

### Setup

- **MatchBox IP address**: the address you open in a browser to reach the MatchBox Control page.
- **HTTP port**: normally 80.
- **Status poll interval**: how often the module reads the box for feedback (1000 ms is the same rate the web page uses).

### Actions

- **Set test pattern**: choose a pattern per output (1-4).
- **Set ident text**: change the text on an ident line. Variables work here.
- **Ident line on/off**: On, Off or Toggle.
- **Set ident line style**: colour, size and position (leave a field on "no change" to keep it).
- **Edge markers on/off**
- **Set logo**
- **Set circle (BLITS / GLITS)**
- **Advanced: set any control**: sends any control name and value. Use this for controls that don't have their own action yet. Control names come from the MatchBox web page (for example `vidPatternCh1`).

### Feedbacks

Pattern is active, Ident line is on, Edge markers are on, Logo is selected, Circle mode is, Output format is.

### Variables

`pattern_1`…`pattern_4`, `logo_1`…`logo_4`, `ident_<output>_<line>` (ident text), `output_format`, `circle`.

### Not yet supported

- Changing the **output format** (read-only for now; it has not been tested off-air).
- Recalling **presets**.
- **Audio** page controls.

Tested against MatchBox web build 4777.
