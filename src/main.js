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
		this.ref = {} // live reference/genlock status text from the Genlock page
		this.armed = null // { kind: 'preset'|'format', id, timer } while a two-press key waits for its second press
		this.pendingFormat = null // output format picked on the RES dial but not taken yet
		this.pendingPreset = null // preset slot picked on the PRESET dial but not taken yet
		this.savedTones = null // the 16 channel tones from before "All CH 1K" was switched on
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
		this.disarm()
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
	 * Video, Audio and reference status are read every poll.
	 * Preset names and genlock settings every 5th poll (they rarely change).
	 */
	async poll(forceSlow = false) {
		if (!this.client || this.polling) return
		this.polling = true
		try {
			const slow = forceSlow || this.pollCount % 5 === 0
			const [video, audio, ref, presets, genlock] = await Promise.all([
				this.client.readPage('video'),
				this.client.readPage('audio'),
				this.client.readStatus('genlock'),
				slow ? this.client.readPage('presets') : null,
				slow ? this.client.readPage('genlock') : null,
			])
			if (Object.keys(video).length === 0) throw new Error('Reply did not look like a MatchBox status page')
			this.pollCount++

			this.state = { ...this.state, ...video, ...audio, ...(presets ?? {}), ...(genlock ?? {}) }
			this.ref = ref
			if (presets) this.applyPresetNames(presets)

			this.updateVariables()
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

	updateVariables() {
		this.setVariableValues(
			buildVariableValues(this.state, this.presetNames, this.ref, {
				armed: this.armed,
				pendingFormat: this.pendingFormat,
				pendingPreset: this.pendingPreset,
			}),
		)
	}

	/**
	 * Two-press safety, shared by preset recall and output-format keys.
	 * The first press arms (kind, id); a second press on the same thing within `timeoutSec` runs `fire`.
	 * Pressing a different preset or format moves the arm there.
	 */
	async armOrFire(kind, id, timeoutSec, description, fire) {
		id = String(id)
		if (this.armed?.kind === kind && this.armed?.id === id) {
			this.disarm()
			await fire()
			return
		}
		this.disarm()
		const secs = Math.max(1, Number(timeoutSec) || 3)
		this.armed = { kind, id, timer: setTimeout(() => this.disarm(), secs * 1000) }
		this.log('info', `${description} armed, press again within ${secs}s`)
		this.checkFeedbacks('preset_armed', 'format_armed')
		this.updateVariables()
	}

	armOrFirePreset(slot, timeoutSec = 3) {
		return this.armOrFire('preset', slot, timeoutSec, `Preset ${Number(slot) + 1}`, () =>
			this.run(`Recall preset ${Number(slot) + 1}`, (c) => c.loadPreset(String(slot))),
		)
	}

	armOrFireFormat(format, timeoutSec = 3) {
		return this.armOrFire('format', format, timeoutSec, `Output format ${format}`, () => this.sendFormat(format))
	}

	disarm() {
		if (!this.armed) return
		clearTimeout(this.armed.timer)
		this.armed = null
		this.checkFeedbacks('preset_armed', 'format_armed')
		this.updateVariables()
	}

	/**
	 * Change the output format (resolution/rate). This drops video on every MatchBox output while it switches.
	 * The web page's Output Format dropdown sends under the alias control name "opFormat3"
	 * (vidSelectAlias('videoGeneration','opFormat4K','opFormat3')); the box reports it back as opFormat4K.
	 * Verified on the MU-18 box (web build 4777), 18 Dec 2026: 1080p59 -> 1080i29 -> 1080p59, reference stayed locked.
	 */
	sendFormat(format) {
		this.pendingFormat = null
		return this.run(`Set output format = ${format}`, (c) => c.setVideo('opFormat3', format), {
			opFormat4K: String(format),
		})
	}

	pendingChanged() {
		this.checkFeedbacks('format_pending')
		this.updateVariables()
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
