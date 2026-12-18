// Value <-> label lists, copied from the MatchBox web UI (build 4777).
// The number is what the box sends/receives; the label is what the web page shows.

const list = (pairs) => pairs.map(([id, label]) => ({ id: String(id), label }))

export const OUTPUTS = [1, 2, 3, 4].map((n) => ({ id: String(n), label: `Output ${n}` }))

export const IDENT_LINES = [0, 1, 2, 3].map((n) => ({ id: String(n), label: `Line ${n + 1}` }))

export const PATTERNS = list([
	[0, 'SMPTE 219'],
	[1, '75% Bars'],
	[2, '100% Bars'],
	[14, '100/75 Bars'],
	[3, 'Luma Ramp'],
	[4, 'Luma Limit Ramp'],
	[5, 'Ramp'],
	[6, 'Limit Ramp'],
	[7, '100% Sweep'],
	[8, '75% Sweep'],
	[9, 'Multi-Burst'],
	[10, 'Pathological'],
	[11, 'BT2111 HLG Narrow'],
	[12, 'BT2111 PQ Narrow'],
	[13, 'BT2111 HLG DR/SR Narrow'],
	[16, 'BT2111 HLG DR/SR NBCU LUT3'],
	[17, 'SMPTE 219 + EQ'],
	[18, 'SMPTE 219 Pyramid'],
	[15, 'EBU 3373 BARS'],
])

export const FORMATS = list([
	[1, '525i29'],
	[2, '625i25'],
	[3, '720p23'],
	[4, '720p24'],
	[5, '720p25'],
	[6, '720p29'],
	[7, '720p30'],
	[8, '720p50'],
	[9, '720p59'],
	[10, '720p60'],
	[13, '1080i25'],
	[14, '1080i29'],
	[15, '1080i30'],
	[16, '1080p23'],
	[17, '1080p24'],
	[18, '1080p25'],
	[19, '1080p29'],
	[20, '1080p30'],
	[21, '1080p50'],
	[22, '1080p59'],
	[23, '1080p60'],
	[24, '1080sf23'],
	[25, '1080sf24'],
	[26, '1080sf25'],
	[27, '1080sf29'],
	[28, '1080sf30'],
	[255, 'Video Input'],
])

export const OFF_ON = list([
	[0, 'Off'],
	[1, 'On'],
])

export const CIRCLE = list([
	[0, 'Off'],
	[1, 'BLITS'],
	[2, 'GLITS'],
	[3, 'Blank'],
])

export const COLOURS = list([
	[0, 'White'],
	[1, 'Red'],
	[2, 'Green'],
	[3, 'Blue'],
	[4, 'Cyan'],
	[5, 'Magenta'],
	[6, 'Yellow'],
	[7, 'Black'],
])

export const IDENT_SIZES = list([
	[3, 'Tiny'],
	[5, 'Small'],
	[8, 'Medium'],
	[12, 'Large'],
	[16, 'Very Large'],
	[20, 'Huge'],
])

export const IDENT_POSITIONS = list([
	[5, 'Position 0'],
	[10, 'Position 1'],
	[15, 'Position 2'],
	[20, 'Position 3'],
	[25, 'Position 4'],
	[65, 'Position 5'],
	[70, 'Position 6'],
	[75, 'Position 7'],
	[80, 'Position 8'],
	[85, 'Position 9'],
])

export const LOGOS = list([
	[0, 'Off'],
	[1, 'Logo-1'],
	[2, 'Logo-2'],
	[3, 'Logo-3'],
	[4, 'Logo-4'],
	[5, 'Logo-5'],
	[6, 'Logo-6'],
	[7, 'Logo-7'],
	[8, 'Logo-8'],
])

/** Look up the label for a value, or fall back to the raw value */
export function labelFor(choices, value) {
	if (value === undefined) return ''
	return choices.find((c) => c.id === String(value))?.label ?? String(value)
}

// ---- Audio page ----

export const CHANNELS = Array.from({ length: 16 }, (_, i) => ({
	id: String(i + 1),
	label: `Ch ${String(i + 1).padStart(2, '0')}`,
}))

export const INTRO_GROUPS = [1, 2, 3, 4].map((n) => ({ id: String(n), label: `Intro ${n}` }))

export const TONES = list([
	[0, 'BLITS1-L'],
	[1, 'BLITS1-R'],
	[2, 'BLITS1-C'],
	[3, 'BLITS1-LFE'],
	[4, 'BLITS1-Ls'],
	[5, 'BLITS1-Rs'],
	[6, 'BLITS2-L'],
	[7, 'BLITS2-R'],
	[8, 'BLITS2-C'],
	[9, 'BLITS2-LFE'],
	[10, 'BLITS2-Ls'],
	[11, 'BLITS2-Rs'],
	[12, 'GLITS A-L'],
	[13, 'GLITS A-R'],
	[14, 'GLITS B-L'],
	[15, 'GLITS B-R'],
	[16, 'GLITS C-L'],
	[17, 'GLITS C-R'],
	[18, 'GLITS D-L'],
	[19, 'GLITS D-R'],
	[20, 'GLITS E-L'],
	[21, 'GLITS E-R'],
	[22, 'GLITS F-L'],
	[23, 'GLITS F-R'],
	[24, 'GLITS G-L'],
	[25, 'GLITS G-R'],
	[26, 'GLITS H-L'],
	[27, 'GLITS H-R'],
	[28, 'CONT 1K'],
	[29, 'Silence'],
])

export const TONE_LEVELS = list([
	[2, '-16 dBFS'],
	[1, '-17 dBFS'],
	[0, '-18 dBFS'],
	[-1, '-19 dBFS'],
	[-2, '-20 dBFS'],
	[-3, '-21 dBFS'],
	[-4, '-22 dBFS'],
	[-5, '-23 dBFS'],
	[-6, '-24 dBFS'],
])

export const TONE_LENGTHS = list([
	[1, '12s'],
	[2, '24s'],
	[3, '36s'],
	[4, '48s'],
])

// The 16-channel layout the box had on MU-18 (Dec 2026): ch1 GLITS A-L ... ch16 GLITS H-R
export const GLITS_LAYOUT = Array.from({ length: 16 }, (_, i) => String(12 + i))

// ---- Presets page ----

export const PRESET_SLOTS = 8

/** Dropdown of preset slots, using the names stored on the box when we have them */
export function presetChoices(names = {}) {
	return Array.from({ length: PRESET_SLOTS }, (_, i) => {
		const name = names[i]
		return { id: String(i), label: name ? `Preset ${i + 1}: ${name}` : `Preset ${i + 1}` }
	})
}

// ---- Genlock page (read-only in this module) ----

export const GENLOCK_SOURCES = list([
	[0, 'Freerun'],
	[1, 'Ref'],
	[4, 'Ref (Frame)'],
	[2, 'SDI'],
])

// ---- HDR / colour space (per output, Video page) ----

export const HDR_FORMATS = list([
	[0, 'SDR'],
	[1, 'HLG'],
	[2, 'PQ'],
])

export const COLOUR_SPACES = list([
	[1, '709'],
	[2, '2020'],
])

/**
 * Next/previous entry in a dropdown list, wrapping at the ends.
 * Used by the dial "menu stacks". An unknown current value starts at the first entry.
 */
export function stepChoice(choices, current, dir) {
	const ids = choices.map((c) => c.id)
	const i = ids.indexOf(String(current))
	if (i < 0) return ids[0]
	return ids[(i + (dir === 'prev' ? -1 : 1) + ids.length) % ids.length]
}
