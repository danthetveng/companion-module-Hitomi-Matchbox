// Talks to the Hitomi MatchBox over its web UI's HTTP API (web build 4777).
// Everything goes to one endpoint: /cgi-bin/mbServerSide.ccgi
//
// What the web page sends (captured from the browser):
//   Video control:  func=controlChange&name=videoGeneration&value=<v>&vControl=<control>
//   Audio control:  func=controlChange&name=<control>&value=<v>
//   Preset name:    func=controlChange&name=presetSetup&value=<text>&vControl=presetName$<slot>
//   Preset recall:  func=preset&op=load&presetID=<0-7>
//   Preset store:   func=preset&op=store&presetID=<0-7>
//   Read a page:    func=updateStatus&menuName=<video|audio|presets|genlock>&oldCount=0
//   Live status:    func=statusPoll&menuName=genlock   (reference / lock status text)
//
// The "read a page" reply is JavaScript the web page runs, with lines like
//   document.getElementById('videoGeneration:vidPatternCh1').value = 1;
//   document.getElementById('identGrpSel0$1').checked = true;
// so we pull the names and values out with a regex.

const ENDPOINT = '/cgi-bin/mbServerSide.ccgi'

const STATE_RE = /getElementById\(\s*['"]([^'"]+)['"]\s*\)\.(value|checked)\s*=\s*(?:'([^']*)'|"([^"]*)"|([^;\n]*))/g

export class MatchboxClient {
	constructor(host, port = 80, timeoutMs = 2000) {
		this.base = `http://${host}:${port || 80}${ENDPOINT}`
		this.timeoutMs = timeoutMs
	}

	/**
	 * Build the query by hand: values are URL-encoded like the web page does,
	 * but control names keep their "$" (e.g. vidIdentTextCh1$0), also like the web page.
	 */
	async #get(params) {
		const query = params
			.filter(([, v]) => v !== undefined)
			.map(([k, v, raw]) => `${k}=${raw ? v : encodeURIComponent(String(v))}`)
			.join('&')
		const res = await fetch(`${this.base}?${query}`, { signal: AbortSignal.timeout(this.timeoutMs) })
		if (!res.ok) throw new Error(`HTTP ${res.status}`)
		return res.text()
	}

	/** Video page control, e.g. setVideo('vidPatternCh1', 1) */
	setVideo(control, value) {
		return this.#get([
			['func', 'controlChange', true],
			['name', 'videoGeneration', true],
			['value', value],
			['vControl', control, true],
		])
	}

	/** Audio page control, e.g. setAudio('toneLevel', -2) */
	setAudio(control, value) {
		return this.#get([
			['func', 'controlChange', true],
			['name', control, true],
			['value', value],
		])
	}

	/** Recall preset slot 0-7 (Preset 1 = slot 0) */
	loadPreset(slot) {
		return this.#get([
			['func', 'preset', true],
			['op', 'load', true],
			['presetID', slot, true],
		])
	}

	/** Save the box's current settings into preset slot 0-7 (overwrites it) */
	storePreset(slot) {
		return this.#get([
			['func', 'preset', true],
			['op', 'store', true],
			['presetID', slot, true],
		])
	}

	/** Change the label of preset slot 0-7 */
	renamePreset(slot, name) {
		return this.#get([
			['func', 'controlChange', true],
			['name', 'presetSetup', true],
			['value', name],
			['vControl', `presetName$${slot}`, true],
		])
	}

	/** Read one web page's controls. menu = 'video' | 'audio' | 'presets' */
	async readPage(menu) {
		const text = await this.#get([
			['func', 'updateStatus', true],
			['menuName', menu, true],
			['oldCount', 0, true],
		])
		return parseState(text)
	}

	/**
	 * Read a page's live status (text the web page shows, e.g. "Locked to genlock source").
	 * Returns { refOutputStatus: 'Locked to genlock source', refStatus: '525i29', 'refCompatiblehover.title': '...', ... }
	 */
	async readStatus(menu) {
		const text = await this.#get([
			['func', 'statusPoll', true],
			['menuName', menu, true],
		])
		return parseStatus(text)
	}
}

const STATUS_RE = /getElementById\(\s*['"]([^'"]+)['"]\s*\)\.(innerHTML|title)\s*=\s*(?:'([^']*)'|"([^"]*)"|([^;\n]*))/g

/** Turn HTML like "&#10004;" or "Ref&nbsp;OK" into plain text */
function htmlToText(html) {
	return html
		.replace(/<[^>]*>/g, ' ')
		.replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
		.replace(/&nbsp;/g, ' ')
		.replace(/&amp;/g, '&')
		.replace(/&lt;/g, '<')
		.replace(/&gt;/g, '>')
		.replace(/\s+/g, ' ')
		.trim()
}

/** Text shown on the page: innerHTML is keyed by element name, title by "name.title" */
export function parseStatus(text) {
	const status = {}
	for (const m of text.matchAll(STATUS_RE)) {
		const id = m[1].includes(':') ? m[1].split(':').pop() : m[1]
		const value = htmlToText(m[3] ?? m[4] ?? m[5] ?? '')
		status[m[2] === 'title' ? `${id}.title` : id] = value
	}
	return status
}

/**
 * Turn the box's JavaScript reply into { control: value }.
 * - Drops the page prefix: 'videoGeneration:vidPatternCh1' -> 'vidPatternCh1', 'presetSetup:presetName$0' -> 'presetName$0'
 * - Checkboxes become '1' / '0'
 * - Radio buttons like identGrpSel0$2 (checked) also set identGrpSel0 = '2'
 */
export function parseState(text) {
	const state = {}
	for (const m of text.matchAll(STATE_RE)) {
		const id = m[1].includes(':') ? m[1].split(':').pop() : m[1]
		let value = (m[3] ?? m[4] ?? m[5] ?? '').trim()
		if (m[2] === 'checked') {
			value = value === 'true' || value === '1' ? '1' : '0'
			const radio = id.match(/^(identGrpSel\d+)\$(\d+)$/)
			if (radio && value === '1') state[radio[1]] = radio[2]
		}
		state[id] = value
	}
	return state
}
