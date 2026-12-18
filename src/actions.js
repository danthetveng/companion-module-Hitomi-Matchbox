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
	CHANNELS,
	INTRO_GROUPS,
	TONES,
	TONE_LEVELS,
	TONE_LENGTHS,
	GLITS_LAYOUT,
	presetChoices,
	FORMATS,
	HDR_FORMATS,
	COLOUR_SPACES,
	labelFor,
	stepChoice,
} from './choices.js'

const outputOpt = { id: 'output', type: 'dropdown', label: 'Output', choices: OUTPUTS, default: '1' }
const lineOpt = { id: 'line', type: 'dropdown', label: 'Ident line', choices: IDENT_LINES, default: '0' }
const channelOpt = { id: 'channel', type: 'dropdown', label: 'Audio channel', choices: CHANNELS, default: '1' }
const onOffToggle = {
	id: 'mode',
	type: 'dropdown',
	label: 'State',
	choices: [...OFF_ON, { id: 'toggle', label: 'Toggle' }],
	default: 'toggle',
}
const noChange = (choices) => [{ id: '', label: '(no change)' }, ...choices]

// The box numbers audio channels from 0 (Ch.01 = 0)
const ch = (channel) => Number(channel) - 1

export function UpdateActions(self) {
	// Works out On/Off/Toggle using the last state we read from the box
	const resolveOnOff = (control, mode) => {
		if (mode !== 'toggle') return mode
		return self.state[control] === '1' ? '0' : '1'
	}
	const audioOnOff = (control, name) => ({
		name,
		options: [onOffToggle],
		callback: async ({ options }) => {
			await self.sendAudio(control, resolveOnOff(control, options.mode))
		},
	})
	const presetSlotOpt = {
		id: 'slot',
		type: 'dropdown',
		label: 'Preset',
		choices: presetChoices(self.presetNames),
		default: '0',
	}

	self.setActionDefinitions({
		// ---------------- Presets ----------------
		preset_load: {
			name: 'Preset: recall',
			description: 'Loads a stored preset. This changes the whole box (video and audio) at once.',
			options: [presetSlotOpt],
			callback: async ({ options }) => {
				await self.run(`Recall preset ${Number(options.slot) + 1}`, (c) => c.loadPreset(options.slot))
			},
		},

		preset_recall_safe: {
			name: 'Preset: recall with two-press safety',
			description:
				'First press arms the preset (button turns amber), a second press within the timeout recalls it. Pressing another preset moves the arm.',
			options: [
				presetSlotOpt,
				{ id: 'timeout', type: 'number', label: 'Second press within (seconds)', default: 3, min: 1, max: 30 },
			],
			callback: async ({ options }) => {
				await self.armOrFirePreset(options.slot, options.timeout)
			},
		},

		preset_disarm: {
			name: 'Preset: cancel armed recall',
			options: [],
			callback: () => self.disarm(),
		},

		preset_pending: {
			name: 'Preset: scroll the PRESET dial (does not recall)',
			description:
				'Picks the next/previous preset without recalling it. Use "Preset: take scrolled preset" on the dial push.',
			options: [
				{
					id: 'dir',
					type: 'dropdown',
					label: 'Direction',
					choices: [
						{ id: 'next', label: 'Next' },
						{ id: 'prev', label: 'Previous' },
						{ id: 'clear', label: 'Clear (nothing picked)' },
					],
					default: 'next',
				},
			],
			callback: ({ options }) => {
				if (options.dir === 'clear') self.pendingPreset = null
				else self.pendingPreset = stepChoice(presetChoices(self.presetNames), self.pendingPreset ?? '-1', options.dir)
				self.pendingChanged()
			},
		},

		preset_take: {
			name: 'Preset: take scrolled preset',
			description: 'Recalls the preset picked with the PRESET dial. Does nothing if none is picked.',
			options: [],
			callback: async () => {
				if (self.pendingPreset === null) return
				const slot = self.pendingPreset
				self.pendingPreset = null
				self.pendingChanged()
				await self.run(`Recall preset ${Number(slot) + 1}`, (c) => c.loadPreset(slot))
			},
		},

		preset_store: {
			name: 'Preset: store current settings (overwrites)',
			description: 'Saves how the box is set up right now into a preset slot, replacing what was there.',
			options: [
				presetSlotOpt,
				{
					id: 'confirm',
					type: 'checkbox',
					label: 'Yes, overwrite this preset when the button is pressed',
					default: false,
				},
			],
			callback: async ({ options }) => {
				if (!options.confirm) {
					self.log('warn', 'Preset store skipped: tick "Yes, overwrite" in the action to enable it')
					return
				}
				await self.run(`Store preset ${Number(options.slot) + 1}`, (c) => c.storePreset(options.slot), {}, false)
				self.poll(true)
			},
		},

		preset_rename: {
			name: 'Preset: rename',
			options: [presetSlotOpt, { id: 'name', type: 'textinput', label: 'New name', default: '', useVariables: true }],
			callback: async ({ options }) => {
				const name = String(options.name ?? '')
				await self.run(
					`Rename preset ${Number(options.slot) + 1} to "${name}"`,
					(c) => c.renamePreset(options.slot, name),
					{ [`presetName$${options.slot}`]: name },
					false,
				)
				self.poll(true)
			},
		},

		// ---------------- Video ----------------
		set_pattern: {
			name: 'Video: set test pattern',
			options: [outputOpt, { id: 'pattern', type: 'dropdown', label: 'Pattern', choices: PATTERNS, default: '0' }],
			callback: async ({ options }) => {
				await self.send(`vidPatternCh${options.output}`, options.pattern)
			},
		},

		set_ident_text: {
			name: 'Video: set ident text',
			description: 'Changes the text on one ident line (variables allowed)',
			options: [outputOpt, lineOpt, { id: 'text', type: 'textinput', label: 'Text', default: '', useVariables: true }],
			callback: async ({ options }) => {
				await self.send(`vidIdentTextCh${options.output}$${options.line}`, options.text ?? '')
			},
		},

		set_ident_enabled: {
			name: 'Video: ident line on/off',
			options: [outputOpt, lineOpt, onOffToggle],
			callback: async ({ options }) => {
				const control = `vidIdentEnaCh${options.output}$${options.line}`
				await self.send(control, resolveOnOff(control, options.mode))
			},
		},

		set_ident_style: {
			name: 'Video: set ident line style',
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
			name: 'Video: edge markers on/off',
			options: [outputOpt, onOffToggle],
			callback: async ({ options }) => {
				const control = `vidEdgeMarksCh${options.output}`
				await self.send(control, resolveOnOff(control, options.mode))
			},
		},

		set_logo: {
			name: 'Video: set logo',
			options: [outputOpt, { id: 'logo', type: 'dropdown', label: 'Logo', choices: LOGOS, default: '0' }],
			callback: async ({ options }) => {
				await self.send(`vidImageFileCh${options.output}`, options.logo)
			},
		},

		set_circle: {
			name: 'Video: set circle (BLITS / GLITS)',
			options: [{ id: 'circle', type: 'dropdown', label: 'Circle', choices: CIRCLE, default: '0' }],
			callback: async ({ options }) => {
				await self.send('circleEna', options.circle)
			},
		},

		// ---------------- Video: output format (resolution) ----------------
		set_output_format: {
			name: 'Video: set output format (instant)',
			description:
				'Changes resolution/rate straight away. Video drops on every MatchBox output while it switches. Sent as control "opFormat3", the same request the web page sends.',
			options: [{ id: 'format', type: 'dropdown', label: 'Format', choices: FORMATS, default: '22' }],
			callback: async ({ options }) => {
				await self.sendFormat(options.format)
			},
		},

		format_recall_safe: {
			name: 'Video: set output format with two-press safety',
			description: 'First press arms (amber), second press within the timeout changes the format.',
			options: [
				{ id: 'format', type: 'dropdown', label: 'Format', choices: FORMATS, default: '22' },
				{ id: 'timeout', type: 'number', label: 'Second press within (seconds)', default: 3, min: 1, max: 30 },
			],
			callback: async ({ options }) => {
				await self.armOrFireFormat(options.format, options.timeout)
			},
		},

		format_pending: {
			name: 'Video: scroll the RES dial (does not change format)',
			description:
				'Picks the next/previous format without sending it. Use "Video: take scrolled format" on the dial push.',
			options: [
				{
					id: 'dir',
					type: 'dropdown',
					label: 'Direction',
					choices: [
						{ id: 'next', label: 'Next' },
						{ id: 'prev', label: 'Previous' },
						{ id: 'clear', label: 'Clear (back to current)' },
					],
					default: 'next',
				},
			],
			callback: ({ options }) => {
				if (options.dir === 'clear') self.pendingFormat = null
				else {
					const next = stepChoice(FORMATS, self.pendingFormat ?? self.state.opFormat4K, options.dir)
					self.pendingFormat = next === self.state.opFormat4K ? null : next
				}
				self.pendingChanged()
			},
		},

		format_take: {
			name: 'Video: take scrolled format',
			description: 'Sends the format picked with the RES dial. Does nothing if none is picked or it already matches.',
			options: [],
			callback: async () => {
				const f = self.pendingFormat
				if (f === null || f === self.state.opFormat4K) {
					self.pendingFormat = null
					self.pendingChanged()
					return
				}
				self.log('info', `Taking output format ${labelFor(FORMATS, f)}`)
				await self.sendFormat(f)
				self.pendingChanged()
			},
		},

		// ---------------- Video: pattern dial, HDR, colour space ----------------
		pattern_step: {
			name: 'Video: next / previous pattern',
			options: [
				outputOpt,
				{
					id: 'dir',
					type: 'dropdown',
					label: 'Direction',
					choices: [
						{ id: 'next', label: 'Next' },
						{ id: 'prev', label: 'Previous' },
					],
					default: 'next',
				},
			],
			callback: async ({ options }) => {
				const control = `vidPatternCh${options.output}`
				await self.send(control, stepChoice(PATTERNS, self.state[control], options.dir))
			},
		},

		set_hdr_format: {
			name: 'Video: set HDR format (SDR / HLG / PQ)',
			options: [
				outputOpt,
				{
					id: 'hdr',
					type: 'dropdown',
					label: 'HDR format',
					choices: [...HDR_FORMATS, { id: 'next', label: 'Next' }, { id: 'prev', label: 'Previous' }],
					default: '0',
				},
			],
			callback: async ({ options }) => {
				const control = `hdrConvTestHdrFormatCh${options.output}`
				const value =
					options.hdr === 'next' || options.hdr === 'prev'
						? stepChoice(HDR_FORMATS, self.state[control], options.hdr)
						: options.hdr
				await self.send(control, value)
			},
		},

		set_colour_space: {
			name: 'Video: set colour space (709 / 2020)',
			options: [
				outputOpt,
				{
					id: 'cs',
					type: 'dropdown',
					label: 'Colour space',
					choices: [...COLOUR_SPACES, { id: 'toggle', label: 'Toggle' }],
					default: '1',
				},
			],
			callback: async ({ options }) => {
				const control = `hdrConvTestColSpaceCh${options.output}`
				const value = options.cs === 'toggle' ? (self.state[control] === '2' ? '1' : '2') : options.cs
				await self.send(control, value)
			},
		},

		// ---------------- Audio: global ----------------
		audio_idents: audioOnOff('audioIdents', 'Audio: idents on/off'),
		audio_common_intro: audioOnOff('commonIntro', 'Audio: common intro on/off'),
		audio_ident_stagger: audioOnOff('identStagger', 'Audio: ident stagger on/off'),

		audio_tone_level: {
			name: 'Audio: set tone level',
			options: [
				{
					id: 'level',
					type: 'dropdown',
					label: 'Level',
					choices: [...TONE_LEVELS, { id: 'up', label: 'Step up (+1 dB)' }, { id: 'down', label: 'Step down (-1 dB)' }],
					default: '-2',
				},
			],
			callback: async ({ options }) => {
				let level = options.level
				if (level === 'up' || level === 'down') {
					const now = Number(self.state.toneLevel ?? -2)
					level = String(Math.min(2, Math.max(-6, now + (level === 'up' ? 1 : -1))))
				}
				await self.sendAudio('toneLevel', level)
			},
		},

		audio_tone_length: {
			name: 'Audio: set tone length',
			options: [{ id: 'length', type: 'dropdown', label: 'Length', choices: TONE_LENGTHS, default: '4' }],
			callback: async ({ options }) => {
				await self.sendAudio('toneLength', options.length)
			},
		},

		// ---------------- Audio: per channel ----------------
		audio_channel_tone: {
			name: 'Audio: set channel tone',
			options: [channelOpt, { id: 'tone', type: 'dropdown', label: 'Tone', choices: TONES, default: '28' }],
			callback: async ({ options }) => {
				await self.sendAudio(`toneSequence${ch(options.channel)}`, options.tone)
			},
		},

		audio_range_tone: {
			name: 'Audio: set tone on a range of channels',
			description:
				'For example all 16 channels to CONT 1K or Silence. "GLITS layout" puts back ch1 GLITS A-L ... ch16 GLITS H-R.',
			options: [
				{ id: 'from', type: 'dropdown', label: 'From channel', choices: CHANNELS, default: '1' },
				{ id: 'to', type: 'dropdown', label: 'To channel', choices: CHANNELS, default: '16' },
				{
					id: 'tone',
					type: 'dropdown',
					label: 'Tone',
					choices: [{ id: 'glits', label: 'GLITS layout (A-L ... H-R)' }, ...TONES],
					default: '28',
				},
			],
			callback: async ({ options }) => {
				const from = Math.min(Number(options.from), Number(options.to))
				const to = Math.max(Number(options.from), Number(options.to))
				for (let c = from; c <= to; c++) {
					const tone = options.tone === 'glits' ? GLITS_LAYOUT[c - 1] : options.tone
					await self.sendAudio(`toneSequence${c - 1}`, tone, false)
				}
				self.poll()
			},
		},

		audio_1k_toggle: {
			name: 'Audio: all channels CONT 1K toggle',
			description:
				'Puts all 16 channels on CONT 1K. Pressed again, puts back the tones they had before. If the module restarted in between, it puts back the GLITS layout (ch1 GLITS A-L ... ch16 GLITS H-R).',
			options: [],
			callback: async () => {
				const tones = Array.from({ length: 16 }, (_, c) => self.state[`toneSequence${c}`])
				const all1k = tones.every((t) => t === '28')
				let target
				if (all1k) {
					target = self.savedTones ?? GLITS_LAYOUT
					self.savedTones = null
				} else {
					self.savedTones = tones.map((t, c) => t ?? GLITS_LAYOUT[c])
					target = Array(16).fill('28')
				}
				for (let c = 0; c < 16; c++) {
					if (tones[c] !== target[c]) await self.sendAudio(`toneSequence${c}`, target[c], false)
				}
				self.poll()
			},
		},

		audio_channel_ident: {
			name: 'Audio: set channel ident text',
			options: [channelOpt, { id: 'text', type: 'textinput', label: 'Ident', default: '', useVariables: true }],
			callback: async ({ options }) => {
				await self.sendAudio(`identText${ch(options.channel)}`, options.text ?? '')
			},
		},

		audio_channel_group: {
			name: 'Audio: set channel intro group',
			description: 'Which intro (1-4) a channel belongs to (the 1 2 3 4 buttons on the Audio page)',
			options: [
				channelOpt,
				{ id: 'group', type: 'dropdown', label: 'Intro group', choices: INTRO_GROUPS, default: '1' },
			],
			callback: async ({ options }) => {
				await self.sendAudio(`identGrpSel${ch(options.channel)}`, options.group)
			},
		},

		audio_intro_text: {
			name: 'Audio: set intro text',
			options: [
				{ id: 'intro', type: 'dropdown', label: 'Intro', choices: INTRO_GROUPS, default: '1' },
				{ id: 'text', type: 'textinput', label: 'Text', default: '', useVariables: true },
			],
			callback: async ({ options }) => {
				await self.sendAudio(`identIntro${options.intro}`, options.text ?? '')
			},
		},

		// ---------------- Advanced ----------------
		set_raw: {
			name: 'Advanced: set any control',
			description:
				'Video controls (e.g. vidPatternCh1) go with "Video page"; Audio controls (e.g. toneLevel) go with "Audio page". Names come from the MatchBox web page.',
			options: [
				{
					id: 'page',
					type: 'dropdown',
					label: 'Page',
					choices: [
						{ id: 'video', label: 'Video page' },
						{ id: 'audio', label: 'Audio page' },
					],
					default: 'video',
				},
				{ id: 'control', type: 'textinput', label: 'Control name', default: 'vidPatternCh1' },
				{ id: 'value', type: 'textinput', label: 'Value', default: '0', useVariables: true },
			],
			callback: async ({ options }) => {
				const control = String(options.control ?? '').trim()
				if (!control) return
				if (options.page === 'audio') await self.sendAudio(control, options.value ?? '')
				else await self.send(control, options.value ?? '')
			},
		},
	})
}
