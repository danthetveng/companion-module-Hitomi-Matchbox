import {
	PATTERNS,
	FORMATS,
	CIRCLE,
	LOGOS,
	TONES,
	TONE_LEVELS,
	TONE_LENGTHS,
	PRESET_SLOTS,
	GENLOCK_SOURCES,
	HDR_FORMATS,
	COLOUR_SPACES,
	labelFor,
} from './choices.js'

const OUT = [1, 2, 3, 4]
const LINES = [0, 1, 2, 3]
const CH = Array.from({ length: 16 }, (_, i) => i + 1)
const onOff = (v) => (v === undefined ? '' : v === '1' ? 'On' : 'Off')

export function UpdateVariableDefinitions(self) {
	const defs = {
		output_format: { name: 'Output format' },
		circle: { name: 'Circle mode (BLITS/GLITS)' },
		audio_idents: { name: 'Audio idents (On/Off)' },
		audio_common_intro: { name: 'Audio common intro (On/Off)' },
		audio_ident_stagger: { name: 'Audio ident stagger (On/Off)' },
		tone_level: { name: 'Tone level' },
		tone_length: { name: 'Tone length' },
		ref_output_status: { name: 'Ref output status (e.g. "Locked to genlock source")' },
		ref_locked: { name: 'Ref locked (Yes/No)' },
		ref_module: { name: 'Module reference format detected' },
		ref_module_status: { name: 'Module reference check (e.g. "Compatible source detected")' },
		ref_frame: { name: 'Frame reference format detected' },
		ref_frame_status: { name: 'Frame reference check' },
		genlock_source: { name: 'Genlock source' },
		genlock_fail_mode: { name: 'Genlock fail mode' },
		preset_armed: { name: 'Preset armed for recall (name, or empty)' },
		format_armed: { name: 'Output format armed (two-press key), or empty' },
		format_pending: { name: 'Output format scrolled on the RES dial but not taken, or empty' },
		format_next: { name: 'RES dial: scrolled format, or the current one if nothing is scrolled' },
		preset_pending: { name: 'PRESET dial: scrolled preset, or empty' },
	}
	for (const o of OUT) {
		defs[`hdr_${o}`] = { name: `Output ${o} HDR format` }
		defs[`colour_space_${o}`] = { name: `Output ${o} colour space` }
		defs[`pattern_${o}`] = { name: `Output ${o} pattern` }
		defs[`logo_${o}`] = { name: `Output ${o} logo` }
		for (const l of LINES) defs[`ident_${o}_${l + 1}`] = { name: `Output ${o} ident line ${l + 1} text` }
	}
	for (const c of CH) {
		defs[`ch${c}_tone`] = { name: `Audio ch ${c} tone` }
		defs[`ch${c}_ident`] = { name: `Audio ch ${c} ident text` }
		defs[`ch${c}_group`] = { name: `Audio ch ${c} intro group` }
	}
	for (const i of [1, 2, 3, 4]) defs[`intro_${i}`] = { name: `Audio intro ${i} text` }
	for (let p = 0; p < PRESET_SLOTS; p++) defs[`preset_${p + 1}_name`] = { name: `Preset ${p + 1} name` }
	self.setVariableDefinitions(defs)
}

/** Turn the raw state from the box into friendly variable values */
export function buildVariableValues(state, presetNames = {}, ref = {}, ui = {}) {
	const presetLabel = (slot) =>
		slot === null || slot === undefined ? '' : `P${Number(slot) + 1}${presetNames[slot] ? ` ${presetNames[slot]}` : ''}`
	const armed = ui.armed ?? null
	const pendingFormat = ui.pendingFormat ?? null
	const values = {
		output_format: labelFor(FORMATS, state.opFormat4K),
		circle: labelFor(CIRCLE, state.circleEna),
		audio_idents: onOff(state.audioIdents),
		audio_common_intro: onOff(state.commonIntro),
		audio_ident_stagger: onOff(state.identStagger),
		tone_level: labelFor(TONE_LEVELS, state.toneLevel),
		tone_length: labelFor(TONE_LENGTHS, state.toneLength),
		ref_output_status: ref.refOutputStatus ?? '',
		ref_locked: isRefLocked(ref) ? 'Yes' : 'No',
		ref_module: ref.refStatus ?? '',
		ref_module_status: ref['refCompatiblehover.title'] ?? '',
		ref_frame: ref.refStatusFrame ?? '',
		ref_frame_status: ref['refFrameCompatiblehover.title'] ?? '',
		genlock_source: labelFor(GENLOCK_SOURCES, state.refSource),
		genlock_fail_mode: labelFor(GENLOCK_SOURCES, state.refFailMode),
		preset_armed: armed?.kind === 'preset' ? presetLabel(armed.id) : '',
		format_armed: armed?.kind === 'format' ? labelFor(FORMATS, armed.id) : '',
		format_pending: pendingFormat === null ? '' : labelFor(FORMATS, pendingFormat),
		format_next: labelFor(FORMATS, pendingFormat ?? state.opFormat4K),
		preset_pending: presetLabel(ui.pendingPreset ?? null),
	}
	for (const o of OUT) {
		values[`hdr_${o}`] = labelFor(HDR_FORMATS, state[`hdrConvTestHdrFormatCh${o}`])
		values[`colour_space_${o}`] = labelFor(COLOUR_SPACES, state[`hdrConvTestColSpaceCh${o}`])
		values[`pattern_${o}`] = labelFor(PATTERNS, state[`vidPatternCh${o}`])
		values[`logo_${o}`] = labelFor(LOGOS, state[`vidImageFileCh${o}`])
		for (const l of LINES) values[`ident_${o}_${l + 1}`] = state[`vidIdentTextCh${o}$${l}`] ?? ''
	}
	for (const c of CH) {
		values[`ch${c}_tone`] = labelFor(TONES, state[`toneSequence${c - 1}`])
		values[`ch${c}_ident`] = state[`identText${c - 1}`] ?? ''
		values[`ch${c}_group`] = state[`identGrpSel${c - 1}`] ?? ''
	}
	for (const i of [1, 2, 3, 4]) values[`intro_${i}`] = state[`identIntro${i}`] ?? ''
	for (let p = 0; p < PRESET_SLOTS; p++) values[`preset_${p + 1}_name`] = presetNames[p] ?? ''
	return values
}

/**
 * The box shows "Locked to genlock source" when it is locked.
 * Anything that doesn't start with "Locked" (freerun, lost, unknown, blank) counts as not locked.
 */
export function isRefLocked(ref = {}) {
	return /^locked/i.test(ref.refOutputStatus ?? '')
}
