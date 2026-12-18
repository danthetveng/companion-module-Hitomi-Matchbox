import { PATTERNS, CIRCLE } from './choices.js'

const baseStyle = (text) => ({ text, size: '14', color: 0xffffff, bgcolor: 0x000000 })
const active = { bgcolor: 0x009900, color: 0xffffff }

export function UpdatePresets(self) {
	const presets = {}
	const sections = []

	// One section of pattern buttons per output
	for (const o of [1, 2, 3, 4]) {
		const ids = []
		for (const p of PATTERNS) {
			const id = `pattern_${o}_${p.id}`
			ids.push(id)
			presets[id] = {
				type: 'simple',
				name: `Output ${o}: ${p.label}`,
				style: baseStyle(p.label),
				steps: [{ down: [{ actionId: 'set_pattern', options: { output: String(o), pattern: p.id } }], up: [] }],
				feedbacks: [{ feedbackId: 'pattern_is', options: { output: String(o), pattern: p.id }, style: active }],
			}
		}
		sections.push({ id: `patterns_${o}`, name: `Patterns - Output ${o}`, definitions: ids })
	}

	// Ident line toggles for output 1, showing the current text
	const identIds = []
	for (const l of [0, 1, 2, 3]) {
		const id = `ident_toggle_1_${l}`
		identIds.push(id)
		presets[id] = {
			type: 'simple',
			name: `Output 1 ident line ${l + 1} on/off`,
			style: baseStyle(`ID ${l + 1}\\n$(${self.label}:ident_1_${l + 1})`),
			steps: [
				{
					down: [{ actionId: 'set_ident_enabled', options: { output: '1', line: String(l), mode: 'toggle' } }],
					up: [],
				},
			],
			feedbacks: [{ feedbackId: 'ident_enabled', options: { output: '1', line: String(l) }, style: active }],
		}
	}
	sections.push({ id: 'idents', name: 'Idents - Output 1', definitions: identIds })

	// Circle (BLITS/GLITS)
	const circleIds = []
	for (const c of CIRCLE) {
		const id = `circle_${c.id}`
		circleIds.push(id)
		presets[id] = {
			type: 'simple',
			name: `Circle: ${c.label}`,
			style: baseStyle(`Circle\\n${c.label}`),
			steps: [{ down: [{ actionId: 'set_circle', options: { circle: c.id } }], up: [] }],
			feedbacks: [{ feedbackId: 'circle_is', options: { circle: c.id }, style: active }],
		}
	}
	sections.push({ id: 'circle', name: 'Circle (BLITS / GLITS)', definitions: circleIds })

	self.setPresetDefinitions(sections, presets)
}
