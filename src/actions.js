import {
	OUTPUTS,
	IDENT_LINES,
	PATTERNS,
	OFF_ON,
	CIRCLE,
	COLOURS,
	IDENT_SIZES,
	IDENT_POSITIONS,
	LOGOS,
} from './choices.js'

const outputOpt = { id: 'output', type: 'dropdown', label: 'Output', choices: OUTPUTS, default: '1' }
const lineOpt = { id: 'line', type: 'dropdown', label: 'Ident line', choices: IDENT_LINES, default: '0' }
const onOffToggle = {
	id: 'mode',
	type: 'dropdown',
	label: 'State',
	choices: [...OFF_ON, { id: 'toggle', label: 'Toggle' }],
	default: 'toggle',
}
const noChange = (choices) => [{ id: '', label: '(no change)' }, ...choices]

export function UpdateActions(self) {
	// Works out On/Off/Toggle using the last state we read from the box
	const resolveOnOff = (control, mode) => {
		if (mode !== 'toggle') return mode
		return self.state[control] === '1' ? '0' : '1'
	}

	self.setActionDefinitions({
		set_pattern: {
			name: 'Set test pattern',
			options: [outputOpt, { id: 'pattern', type: 'dropdown', label: 'Pattern', choices: PATTERNS, default: '0' }],
			callback: async ({ options }) => {
				await self.send(`vidPatternCh${options.output}`, options.pattern)
			},
		},

		set_ident_text: {
			name: 'Set ident text',
			description: 'Changes the text on one ident line (variables allowed)',
			options: [outputOpt, lineOpt, { id: 'text', type: 'textinput', label: 'Text', default: '', useVariables: true }],
			callback: async ({ options }) => {
				await self.send(`vidIdentTextCh${options.output}$${options.line}`, options.text ?? '')
			},
		},

		set_ident_enabled: {
			name: 'Ident line on/off',
			options: [outputOpt, lineOpt, onOffToggle],
			callback: async ({ options }) => {
				const control = `vidIdentEnaCh${options.output}$${options.line}`
				await self.send(control, resolveOnOff(control, options.mode))
			},
		},

		set_ident_style: {
			name: 'Set ident line style',
			description: 'Leave any field on "(no change)" to keep it as it is',
			options: [
				outputOpt,
				lineOpt,
				{ id: 'colour', type: 'dropdown', label: 'Colour', choices: noChange(COLOURS), default: '' },
				{ id: 'size', type: 'dropdown', label: 'Size', choices: noChange(IDENT_SIZES), default: '' },
				{ id: 'position', type: 'dropdown', label: 'Position', choices: noChange(IDENT_POSITIONS), default: '' },
			],
			callback: async ({ options }) => {
				const suffix = `Ch${options.output}$${options.line}`
				if (options.colour !== '') await self.send(`vidIdentColour${suffix}`, options.colour, false)
				if (options.size !== '') await self.send(`vidIdentSize${suffix}`, options.size, false)
				if (options.position !== '') await self.send(`vidIdentPos${suffix}`, options.position, false)
				self.poll()
			},
		},

		set_edge_markers: {
			name: 'Edge markers on/off',
			options: [outputOpt, onOffToggle],
			callback: async ({ options }) => {
				const control = `vidEdgeMarksCh${options.output}`
				await self.send(control, resolveOnOff(control, options.mode))
			},
		},

		set_logo: {
			name: 'Set logo',
			options: [outputOpt, { id: 'logo', type: 'dropdown', label: 'Logo', choices: LOGOS, default: '0' }],
			callback: async ({ options }) => {
				await self.send(`vidImageFileCh${options.output}`, options.logo)
			},
		},

		set_circle: {
			name: 'Set circle (BLITS / GLITS)',
			options: [{ id: 'circle', type: 'dropdown', label: 'Circle', choices: CIRCLE, default: '0' }],
			callback: async ({ options }) => {
				await self.send('circleEna', options.circle)
			},
		},

		set_raw: {
			name: 'Advanced: set any control',
			description: 'Send a raw control name and value (names come from the MatchBox web page, e.g. vidPatternCh1)',
			options: [
				{ id: 'control', type: 'textinput', label: 'Control name (vControl)', default: 'vidPatternCh1' },
				{ id: 'value', type: 'textinput', label: 'Value', default: '0', useVariables: true },
			],
			callback: async ({ options }) => {
				if (!options.control) return
				await self.send(String(options.control).trim(), options.value ?? '')
			},
		},
	})
}
