## Hitomi MatchBox

Controls a Hitomi MatchBox generator through the same HTTP calls its web page uses. No login is needed.

### Setup

- **MatchBox IP address**: the address you open in a browser to reach the MatchBox Control page.
- **HTTP port**: normally 80.
- **Status poll interval**: how often the module reads the box for feedback (1000 ms is the same rate the web page uses).

### Presets

- **Preset: recall**: loads one of the 8 preset slots. The dropdown shows the names stored on the box. A recall changes video and audio at once, and unlike the web page it does **not** ask "are you sure".
- **Preset: store current settings (overwrites)**: saves the box's current setup into a slot. Nothing happens unless you tick **"Yes, overwrite"** in the action.
- **Preset: rename**

### Video

- **Set test pattern** (outputs 1-4)
- **Set ident text** (variables work), **ident line on/off**, **ident line style** (colour, size, position)
- **Edge markers on/off**, **Set logo**, **Set circle (BLITS / GLITS)**

### Audio

- **Idents on/off**, **Common intro on/off**, **Ident stagger on/off** (On, Off or Toggle)
- **Set tone level** (-16 to -24 dBFS, or step up/down 1 dB), **Set tone length**
- **Set channel tone** (any BLITS/GLITS leg, CONT 1K or Silence on channels 1-16)
- **Set tone on a range of channels**: e.g. all 16 to CONT 1K, or back to the "GLITS layout" (ch1 GLITS A-L … ch16 GLITS H-R)
- **Set channel ident text**, **Set channel intro group** (the 1 2 3 4 buttons), **Set intro text**

### Advanced

- **Set any control**: sends any control name and value from the Video or Audio page, for anything without its own action.

### Feedbacks

- Video: pattern, ident line on, edge markers, logo, circle, output format.
- Audio: idents / common intro / stagger on, tone level, tone length, channel tone, all 16 channels on a tone, channel intro group.

### Variables

- Video: `pattern_1`…`pattern_4`, `logo_1`…`logo_4`, `ident_<output>_<line>`, `output_format`, `circle`
- Audio: `audio_idents`, `audio_common_intro`, `audio_ident_stagger`, `tone_level`, `tone_length`, `ch<1-16>_tone`, `ch<1-16>_ident`, `ch<1-16>_group`, `intro_1`…`intro_4`
- Presets: `preset_1_name`…`preset_8_name`

### Not yet supported

- Changing the **output format** (read-only for now; it has not been tested off-air).
- **Restore Defaults**, settings download/upload, and the System page.

Tested against MatchBox web build 4777.
