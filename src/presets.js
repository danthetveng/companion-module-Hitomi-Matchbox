import { PATTERNS, CIRCLE, PRESET_SLOTS } from './choices.js'

const baseStyle = (text, size = '14') => ({ text, size, color: 0xffffff, bgcolor: 0x000000 })
const active = { bgcolor: 0x009900, color: 0xffffff }

/** Helper for a one-press button with an optional green feedback */
function button(name, text, actionId, options, feedback) {
	return {
		type: 'simple',
		name,
		style: baseStyle(text),
		steps: [{ down: [{ actionId, options }], up: [] }],
		feedbacks: feedback ? [{ ...feedback, style: active }] : [],
	}
}

export function UpdatePresets(self) {
	const v = (name) => `$(${self.label}:${name})`
	const presets = {}
	const sections = []
	const add = (sectionId, sectionName, items) => {
		const ids = []
		for (const [id, def] of items) {
			presets[id] = def
			ids.push(id)
		}
		sections.push({ id: sectionId, name: sectionName, definitions: ids })
	}

	// ---- Preset recall: the button shows the name stored on the box ----
	add(
		'preset_recall',
		'Preset recall',
		Array.from({ length: PRESET_SLOTS }, (_, i) => [
			`preset_load_${i}`,
			button(
				`Recall preset ${i + 1}${self.presetNames[i] ? ` (${self.presetNames[i]})` : ''}`,
				`P${i + 1}\\n${v(`preset_${i + 1}_name`)}`,
				'preset_load',
				{
					slot: String(i),
				},
			),
		]),
	)

	// ---- Audio ----
	add('audio', 'Audio', [
		[
			'audio_idents',
			button(
				'Idents on/off',
				'AUDIO\\nIDENTS\\n$(' + self.label + ':audio_idents)',
				'audio_idents',
				{ mode: 'toggle' },
				{
					feedbackId: 'audio_idents_on',
					options: {},
				},
			),
		],
		[
			'audio_common_intro',
			button(
				'Common intro on/off',
				'COMMON\\nINTRO',
				'audio_common_intro',
				{ mode: 'toggle' },
				{
					feedbackId: 'audio_common_intro_on',
					options: {},
				},
			),
		],
		[
			'audio_ident_stagger',
			button(
				'Ident stagger on/off',
				'IDENT\\nSTAGGER',
				'audio_ident_stagger',
				{ mode: 'toggle' },
				{
					feedbackId: 'audio_ident_stagger_on',
					options: {},
				},
			),
		],
		['audio_level_up', button('Tone level up', `TONE +\\n${v('tone_level')}`, 'audio_tone_level', { level: 'up' })],
		[
			'audio_level_down',
			button('Tone level down', `TONE -\\n${v('tone_level')}`, 'audio_tone_level', { level: 'down' }),
		],
		[
			'audio_all_1k',
			button(
				'All channels CONT 1K',
				'ALL CH\\n1K',
				'audio_range_tone',
				{ from: '1', to: '16', tone: '28' },
				{
					feedbackId: 'audio_all_tone_is',
					options: { tone: '28' },
				},
			),
		],
		[
			'audio_all_silence',
			button(
				'All channels Silence',
				'ALL CH\\nSILENCE',
				'audio_range_tone',
				{ from: '1', to: '16', tone: '29' },
				{
					feedbackId: 'audio_all_tone_is',
					options: { tone: '29' },
				},
			),
		],
		[
			'audio_all_glits',
			button('All channels back to GLITS layout', 'ALL CH\\nGLITS', 'audio_range_tone', {
				from: '1',
				to: '16',
				tone: 'glits',
			}),
		],
	])

	// ---- Pattern buttons, one section per output ----
	for (const o of [1, 2, 3, 4]) {
		add(
			`patterns_${o}`,
			`Patterns - Output ${o}`,
			PATTERNS.map((p) => [
				`pattern_${o}_${p.id}`,
				button(
					`Output ${o}: ${p.label}`,
					p.label,
					'set_pattern',
					{ output: String(o), pattern: p.id },
					{
						feedbackId: 'pattern_is',
						options: { output: String(o), pattern: p.id },
					},
				),
			]),
		)
	}

	// ---- Video ident toggles for output 1, showing the current text ----
	add(
		'idents',
		'Video idents - Output 1',
		[0, 1, 2, 3].map((l) => [
			`ident_toggle_1_${l}`,
			button(
				`Output 1 ident line ${l + 1} on/off`,
				`ID ${l + 1}\\n${v(`ident_1_${l + 1}`)}`,
				'set_ident_enabled',
				{
					output: '1',
					line: String(l),
					mode: 'toggle',
				},
				{ feedbackId: 'ident_enabled', options: { output: '1', line: String(l) } },
			),
		]),
	)

	// ---- Circle (BLITS/GLITS) ----
	add(
		'circle',
		'Circle (BLITS / GLITS)',
		CIRCLE.map((c) => [
			`circle_${c.id}`,
			button(
				`Circle: ${c.label}`,
				`Circle\\n${c.label}`,
				'set_circle',
				{ circle: c.id },
				{
					feedbackId: 'circle_is',
					options: { circle: c.id },
				},
			),
		]),
	)

	self.setPresetDefinitions(sections, presets)
}
