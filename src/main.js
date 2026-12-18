import { InstanceBase, Regex, InstanceStatus } from '@companion-module/base'
import { UpgradeScripts } from './upgrades.js'
import { UpdateActions } from './actions.js'
import { UpdateFeedbacks } from './feedbacks.js'
import { UpdateVariableDefinitions, buildVariableValues } from './variables.js'
import { UpdatePresets } from './presets.js'
import { MatchboxClient } from './api.js'

export { UpgradeScripts }

const FEEDBACK_IDS = ['pattern_is', 'ident_enabled', 'edge_markers_on', 'logo_is', 'circle_is', 'format_is']

export default class MatchboxInstance extends InstanceBase {
	constructor(internal) {
		super(internal)
		this.state = {} // last values read from the box, keyed by control name
		this.pollTimer = null
		this.polling = false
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
		this.poll()
		this.pollTimer = setInterval(() => this.poll(), Math.max(250, Number(this.config.pollInterval) || 1000))
	}

	stop() {
		if (this.pollTimer) clearInterval(this.pollTimer)
		this.pollTimer = null
		this.client = null
	}

	/** Read the box and update feedbacks/variables. Skips if a poll is already running. */
	async poll() {
		if (!this.client || this.polling) return
		this.polling = true
		try {
			const state = await this.client.getVideoState()
			if (Object.keys(state).length === 0) throw new Error('Reply did not look like a MatchBox status page')
			this.state = state
			this.setVariableValues(buildVariableValues(state))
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

	/** Send one control change, then refresh state so feedback updates right away */
	async send(control, value, refresh = true) {
		if (!this.client) {
			this.log('warn', 'Not connected, command not sent')
			return
		}
		try {
			this.log('debug', `Set ${control} = ${value}`)
			await this.client.setControl(control, value)
			this.state[control] = String(value) // optimistic, so toggles work before the next poll
			this.checkFeedbacks(...FEEDBACK_IDS)
		} catch (err) {
			this.log('error', `Failed to set ${control}: ${err?.message ?? err}`)
		}
		if (refresh) this.poll()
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
