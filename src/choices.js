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
