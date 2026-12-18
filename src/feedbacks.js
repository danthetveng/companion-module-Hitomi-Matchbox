import { OUTPUTS, IDENT_LINES, PATTERNS, FORMATS, CIRCLE, LOGOS } from './choices.js'

const outputOpt = { id: 'output', type: 'dropdown', label: 'Output', choices: OUTPUTS, default: '1' }
const lineOpt = { id: 'line', type: 'dropdown', label: 'Ident line', choices: IDENT_LINES, default: '0' }
const activeStyle = { bgcolor: 0x009900, color: 0xffffff }

export function UpdateFeedbacks(self) {
	self.setFeedbackDefinitions({
		pattern_is: {
			name: 'Pattern is active',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, { id: 'pattern', type: 'dropdown', label: 'Pattern', choices: PATTERNS, default: '0' }],
			callback: ({ options }) => self.state[`vidPatternCh${options.output}`] === String(options.pattern),
		},

		ident_enabled: {
			name: 'Ident line is on',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, lineOpt],
			callback: ({ options }) => self.state[`vidIdentEnaCh${options.output}$${options.line}`] === '1',
		},

		edge_markers_on: {
			name: 'Edge markers are on',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt],
			callback: ({ options }) => self.state[`vidEdgeMarksCh${options.output}`] === '1',
		},

		logo_is: {
			name: 'Logo is selected',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, { id: 'logo', type: 'dropdown', label: 'Logo', choices: LOGOS, default: '1' }],
			callback: ({ options }) => self.state[`vidImageFileCh${options.output}`] === String(options.logo),
		},

		circle_is: {
			name: 'Circle mode is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'circle', type: 'dropdown', label: 'Circle', choices: CIRCLE, default: '2' }],
			callback: ({ options }) => self.state.circleEna === String(options.circle),
		},

		format_is: {
			name: 'Output format is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'format', type: 'dropdown', label: 'Format', choices: FORMATS, default: '22' }],
			callback: ({ options }) => self.state.opFormat4K === String(options.format),
		},
	})
}
