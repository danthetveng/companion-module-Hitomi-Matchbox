import { InstanceBase, Regex, InstanceStatus } from '@companion-module/base'
import { UpgradeScripts } from './upgrades.js'
import { UpdateActions } from './actions.js'
import { UpdateFeedbacks, FEEDBACK_IDS } from './feedbacks.js'
import { UpdateVariableDefinitions, buildVariableValues } from './variables.js'
import { UpdatePresets } from './presets.js'
import { MatchboxClient } from './api.js'
import { PRESET_SLOTS } from './choices.js'

export { UpgradeScripts }

export default class MatchboxInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.state = {} // last values read from the box (video + audio + preset names), keyed by control name
		this.presetNames = {} // { 0: '720P', 1: '1080i', ... }
		this.pollTimer = null
		this.polling = false
		this.pollCount = 0
		this.lastError = null
	}

	async init(config) {
		this.config = config
		this.updateActions()
		this.updateFeedbacks()
		this.updateVariableDefinitions()
		this.updatePresets()
		this.start()
	}

	async destroy() {
		this.stop()
	}

	async configUpdated(config) {
		this.config = config
		this.stop()
		this.state = {}
		this.start()
	}

	getConfigFields() {
		return [
			{ type: 'textinput', id: 'host', label: 'MatchBox IP address', width: 8, regex: Regex.HOSTNAME, default: '' },
			{ type: 'number', id: 'port', label: 'HTTP port', width: 4, min: 1, max: 65535, default: 80 },
			{
				type: 'number',
				id: 'pollInterval',
				label: 'Status poll interval (ms)',
				description: 'How often to read the box for feedback. 1000 matches the web page.',
				width: 6,
				min: 250,
				max: 10000,
				default: 1000,
			},
		]
	}

	start() {
		if (!this.config?.host) {
			this.updateStatus(InstanceStatus.BadConfig, 'Enter the MatchBox IP address')
			return
		}
		this.client = new MatchboxClient(this.config.host, this.config.port || 80)
		this.updateStatus(InstanceStatus.Connecting)
		this.pollCount = 0
		this.poll()
		this.pollTimer = setInterval(() => this.poll(), Math.max(250, Number(this.config.pollInterval) || 1000))
	}

	stop() {
		if (this.pollTimer) clearInterval(this.pollTimer)
		this.pollTimer = null
		this.client = null
	}

	/**
	 * Read the box and update feedbacks/variables. Skips if a poll is already running.
	 * Video and Audio are read every poll; preset names every 5th poll (they rarely change).
	 */
	async poll(forcePresets = false) {
		if (!this.client || this.polling) return
		this.polling = true
		try {
			const readPresets = forcePresets || this.pollCount % 5 === 0
			const [video, audio, presets] = await Promise.all([
				this.client.readPage('video'),
				this.client.readPage('audio'),
				readPresets ? this.client.readPage('presets') : null,
			])
			if (Object.keys(video).length === 0) throw new Error('Reply did not look like a MatchBox status page')
			this.pollCount++

			this.state = { ...this.state, ...video, ...audio, ...(presets ?? {}) }
			if (presets) this.applyPresetNames(presets)

			this.setVariableValues(buildVariableValues(this.state, this.presetNames))
			this.checkFeedbacks(...FEEDBACK_IDS)
			if (this.lastError !== null) this.log('info', 'Connected to MatchBox')
			this.lastError = null
			this.updateStatus(InstanceStatus.Ok)
		} catch (err) {
			const msg = err?.name === 'TimeoutError' ? 'No reply (timeout)' : String(err?.message ?? err)
			if (msg !== this.lastError) this.log('error', `MatchBox poll failed: ${msg}`)
			this.lastError = msg
			this.updateStatus(InstanceStatus.ConnectionFailure, msg)
		} finally {
			this.polling = false
		}
	}

	/** When preset labels change on the box, refresh the dropdowns and preset buttons */
	applyPresetNames(presets) {
		const names = {}
		for (let i = 0; i < PRESET_SLOTS; i++) names[i] = presets[`presetName$${i}`] ?? ''
		if (JSON.stringify(names) !== JSON.stringify(this.presetNames)) {
			this.presetNames = names
			this.updateActions()
			this.updatePresets()
		}
	}

	/**
	 * Run one command against the box, then refresh state so feedback updates right away.
	 * `optimistic` is { control: value } written into our state straight away, so toggles work before the next poll.
	 */
	async run(description, fn, optimistic = {}, refresh = true) {
		if (!this.client) {
			this.log('warn', `Not connected, "${description}" not sent`)
			return
		}
		try {
			this.log('debug', description)
			await fn(this.client)
			Object.assign(this.state, optimistic)
			this.checkFeedbacks(...FEEDBACK_IDS)
		} catch (err) {
			this.log('error', `Failed: ${description}: ${err?.message ?? err}`)
		}
		if (refresh) this.poll()
	}

	/** Video page control */
	send(control, value, refresh = true) {
		return this.run(
			`Set ${control} = ${value}`,
			(c) => c.setVideo(control, value),
			{ [control]: String(value) },
			refresh,
		)
	}

	/** Audio page control */
	sendAudio(control, value, refresh = true) {
		return this.run(
			`Set ${control} = ${value}`,
			(c) => c.setAudio(control, value),
			{ [control]: String(value) },
			refresh,
		)
	}

	updateActions() {
		UpdateActions(this)
	}

	updateFeedbacks() {
		UpdateFeedbacks(this)
	}

	updateVariableDefinitions() {
		UpdateVariableDefinitions(this)
	}

	updatePresets() {
		UpdatePresets(this)
	}
}
