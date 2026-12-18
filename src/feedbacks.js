import {
	OUTPUTS,
	IDENT_LINES,
	PATTERNS,
	FORMATS,
	CIRCLE,
	LOGOS,
	CHANNELS,
	INTRO_GROUPS,
	TONES,
	TONE_LEVELS,
	TONE_LENGTHS,
} from './choices.js'

const outputOpt = { id: 'output', type: 'dropdown', label: 'Output', choices: OUTPUTS, default: '1' }
const lineOpt = { id: 'line', type: 'dropdown', label: 'Ident line', choices: IDENT_LINES, default: '0' }
const channelOpt = { id: 'channel', type: 'dropdown', label: 'Audio channel', choices: CHANNELS, default: '1' }
const activeStyle = { bgcolor: 0x009900, color: 0xffffff }
const ch = (channel) => Number(channel) - 1

export const FEEDBACK_IDS = [
	'pattern_is',
	'ident_enabled',
	'edge_markers_on',
	'logo_is',
	'circle_is',
	'format_is',
	'audio_idents_on',
	'audio_common_intro_on',
	'audio_ident_stagger_on',
	'audio_tone_level_is',
	'audio_tone_length_is',
	'audio_channel_tone_is',
	'audio_all_tone_is',
	'audio_channel_group_is',
]

export function UpdateFeedbacks(self) {
	const isOn = (control, name) => ({
		name,
		type: 'boolean',
		defaultStyle: activeStyle,
		options: [],
		callback: () => self.state[control] === '1',
	})

	self.setFeedbackDefinitions({
		// ---------------- Video ----------------
		pattern_is: {
			name: 'Video: pattern is active',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, { id: 'pattern', type: 'dropdown', label: 'Pattern', choices: PATTERNS, default: '0' }],
			callback: ({ options }) => self.state[`vidPatternCh${options.output}`] === String(options.pattern),
		},

		ident_enabled: {
			name: 'Video: ident line is on',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, lineOpt],
			callback: ({ options }) => self.state[`vidIdentEnaCh${options.output}$${options.line}`] === '1',
		},

		edge_markers_on: {
			name: 'Video: edge markers are on',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt],
			callback: ({ options }) => self.state[`vidEdgeMarksCh${options.output}`] === '1',
		},

		logo_is: {
			name: 'Video: logo is selected',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [outputOpt, { id: 'logo', type: 'dropdown', label: 'Logo', choices: LOGOS, default: '1' }],
			callback: ({ options }) => self.state[`vidImageFileCh${options.output}`] === String(options.logo),
		},

		circle_is: {
			name: 'Video: circle mode is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'circle', type: 'dropdown', label: 'Circle', choices: CIRCLE, default: '2' }],
			callback: ({ options }) => self.state.circleEna === String(options.circle),
		},

		format_is: {
			name: 'Video: output format is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'format', type: 'dropdown', label: 'Format', choices: FORMATS, default: '22' }],
			callback: ({ options }) => self.state.opFormat4K === String(options.format),
		},

		// ---------------- Audio ----------------
		audio_idents_on: isOn('audioIdents', 'Audio: idents are on'),
		audio_common_intro_on: isOn('commonIntro', 'Audio: common intro is on'),
		audio_ident_stagger_on: isOn('identStagger', 'Audio: ident stagger is on'),

		audio_tone_level_is: {
			name: 'Audio: tone level is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'level', type: 'dropdown', label: 'Level', choices: TONE_LEVELS, default: '-2' }],
			callback: ({ options }) => self.state.toneLevel === String(options.level),
		},

		audio_tone_length_is: {
			name: 'Audio: tone length is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'length', type: 'dropdown', label: 'Length', choices: TONE_LENGTHS, default: '4' }],
			callback: ({ options }) => self.state.toneLength === String(options.length),
		},

		audio_channel_tone_is: {
			name: 'Audio: channel tone is',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [channelOpt, { id: 'tone', type: 'dropdown', label: 'Tone', choices: TONES, default: '28' }],
			callback: ({ options }) => self.state[`toneSequence${ch(options.channel)}`] === String(options.tone),
		},

		audio_all_tone_is: {
			name: 'Audio: all 16 channels are on a tone',
			description: 'True when every channel is on the chosen tone (e.g. all CONT 1K)',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [{ id: 'tone', type: 'dropdown', label: 'Tone', choices: TONES, default: '28' }],
			callback: ({ options }) => {
				for (let c = 0; c < 16; c++) if (self.state[`toneSequence${c}`] !== String(options.tone)) return false
				return true
			},
		},

		audio_channel_group_is: {
			name: 'Audio: channel is in intro group',
			type: 'boolean',
			defaultStyle: activeStyle,
			options: [
				channelOpt,
				{ id: 'group', type: 'dropdown', label: 'Intro group', choices: INTRO_GROUPS, default: '1' },
			],
			callback: ({ options }) => self.state[`identGrpSel${ch(options.channel)}`] === String(options.group),
		},
	})
}
