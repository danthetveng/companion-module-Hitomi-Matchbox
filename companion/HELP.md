## Hitomi MatchBox

Controls a Hitomi MatchBox generator through the same HTTP calls its web page uses. No login is needed.

### Setup

- **MatchBox IP address**: the address you open in a browser to reach the MatchBox Control page.
- **HTTP port**: normally 80.
- **Status poll interval**: how often the module reads the box for feedback (1000 ms is the same rate the web page uses).

### Presets

- **Preset: recall with two-press safety** (used by the ready-made buttons): the first press arms the preset and the button turns **amber**; a second press within 3 seconds (adjustable) recalls it. Pressing a different preset moves the arm; **Preset: cancel armed recall** clears it.
- **Preset: recall**: one press, no safety. Useful inside a macro. A recall changes video and audio at once.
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
- **All channels CONT 1K toggle**: puts all 16 channels on 1K (button goes red); press again to put back the exact tones they had before. If Companion or the module restarted in between, it puts back the GLITS layout instead.
- **Set tone on a range of channels**: e.g. all 16 to CONT 1K, or back to the "GLITS layout" (ch1 GLITS A-L … ch16 GLITS H-R)
- **Set channel ident text**, **Set channel intro group** (the 1 2 3 4 buttons), **Set intro text**

### Reference / genlock status (read-only)

Read from the Genlock page about once a second:

- Feedback **Reference: locked**: true while Ref Output Status reads "Locked to genlock source". The ready-made REF button is green when locked and red when not.
- Feedback **Reference: compatible source detected** (module or frame reference), **Reference: genlock source is**.
- Variables: `ref_output_status`, `ref_locked` (Yes/No), `ref_module`, `ref_module_status`, `ref_frame`, `ref_frame_status`, `genlock_source`, `genlock_fail_mode`.

### Advanced

- **Set any control**: sends any control name and value from the Video or Audio page, for anything without its own action.

### Feedbacks

- Video: pattern, ident line on, edge markers, logo, circle, output format.
- Audio: idents / common intro / stagger on, tone level, tone length, channel tone, all 16 channels on a tone, channel intro group.

### Variables

- Video: `pattern_1`…`pattern_4`, `logo_1`…`logo_4`, `ident_<output>_<line>`, `output_format`, `circle`
- Audio: `audio_idents`, `audio_common_intro`, `audio_ident_stagger`, `tone_level`, `tone_length`, `ch<1-16>_tone`, `ch<1-16>_ident`, `ch<1-16>_group`, `intro_1`…`intro_4`
- Presets: `preset_1_name`…`preset_8_name`, `preset_armed`
- Reference: see the section above

### Not yet supported

- Changing the **output format** (read-only for now; it has not been tested off-air).
- Changing genlock source, fail mode or timing (status only for now).
- **Restore Defaults**, settings download/upload, and the System page (frame status, SFPs, temperature).

Tested against MatchBox web build 4777.
