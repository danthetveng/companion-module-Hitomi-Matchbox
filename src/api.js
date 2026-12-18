// Talks to the Hitomi MatchBox over its web UI's HTTP API.
//
// What we learned from the web page (build 4777):
//   Set a control:  GET /cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=<v>&vControl=<control>
//   Read state:     GET /cgi-bin/mbServerSide.ccgi?func=updateStatus&menuName=video&oldCount=0
//
// The state reply is JavaScript that the web page runs, with lines like
//   document.getElementById('videoGeneration:vidPatternCh1').value = 1;
// so we pull the control names and values out of it with a regex.

const ENDPOINT = '/cgi-bin/mbServerSide.ccgi'
const GROUP = 'videoGeneration'

// Matches: videoGeneration:<control>')  .value|.checked =  <value>
const STATE_RE = /(\w+):([\w$]+)['"]\s*\)\.(value|checked)\s*=\s*(?:'([^']*)'|"([^"]*)"|([^;\n]*))/g

export class MatchboxClient {
	constructor(host, port = 80, timeoutMs = 2000) {
		this.base = `http://${host}:${port || 80}${ENDPOINT}`
		this.timeoutMs = timeoutMs
	}

	async #get(query) {
		const res = await fetch(`${this.base}?${query}`, { signal: AbortSignal.timeout(this.timeoutMs) })
		if (!res.ok) throw new Error(`HTTP ${res.status}`)
		return res.text()
	}

	/**
	 * Change one control, e.g. setControl('vidPatternCh1', 1)
	 * The value is URL-encoded the same way the web page does it (so ident text with spaces works).
	 * The control name is sent as-is (the page does not encode the "$" in names like vidIdentTextCh1$0).
	 */
	async setControl(control, value) {
		const query = `func=controlChange&name=${GROUP}&value=${encodeURIComponent(String(value))}&vControl=${control}`
		return this.#get(query)
	}

	/** Read every Video-page control. Returns { vidPatternCh1: '1', vidIdentTextCh1$0: 'LIVE MEDIA', ... } */
	async getVideoState() {
		const text = await this.#get('func=updateStatus&menuName=video&oldCount=0')
		return parseState(text)
	}
}

export function parseState(text, group = GROUP) {
	const state = {}
	for (const m of text.matchAll(STATE_RE)) {
		if (m[1] !== group) continue
		let value = (m[4] ?? m[5] ?? m[6] ?? '').trim()
		if (m[3] === 'checked') value = value === 'true' || value === '1' ? '1' : '0'
		state[m[2]] = value
	}
	return state
}
