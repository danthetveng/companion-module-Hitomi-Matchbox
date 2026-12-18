import { PATTERNS, FORMATS, CIRCLE, LOGOS, labelFor } from './choices.js'

const OUT = [1, 2, 3, 4]
const LINES = [0, 1, 2, 3]

export function UpdateVariableDefinitions(self) {
	const defs = {
		output_format: { name: 'Output format' },
		circle: { name: 'Circle mode (BLITS/GLITS)' },
	}
	for (const o of OUT) {
		defs[`pattern_${o}`] = { name: `Output ${o} pattern` }
		defs[`logo_${o}`] = { name: `Output ${o} logo` }
		for (const l of LINES) {
			defs[`ident_${o}_${l + 1}`] = { name: `Output ${o} ident line ${l + 1} text` }
		}
	}
	self.setVariableDefinitions(defs)
}

/** Turn the raw state from the box into friendly variable values */
export function buildVariableValues(state) {
	const values = {
		output_format: labelFor(FORMATS, state.opFormat4K),
		circle: labelFor(CIRCLE, state.circleEna),
	}
	for (const o of OUT) {
		values[`pattern_${o}`] = labelFor(PATTERNS, state[`vidPatternCh${o}`])
		values[`logo_${o}`] = labelFor(LOGOS, state[`vidImageFileCh${o}`])
		for (const l of LINES) {
			values[`ident_${o}_${l + 1}`] = state[`vidIdentTextCh${o}$${l}`] ?? ''
		}
	}
	return values
}
