// Runs the module code against a fake MatchBox on localhost.
// Usage: npm test
import http from 'node:http'
import assert from 'node:assert/strict'
import MatchboxInstance from '../src/main.js'
import { parseState } from '../src/api.js'

// ---- fake MatchBox -------------------------------------------------------
const box = {
	vidPatternCh1: '0',
	vidPatternCh2: '0',
	opFormat4K: '22',
	circleEna: '2',
	vidEdgeMarksCh1: '0',
	vidImageFileCh1: '1',
	vidIdentTextCh1$0: 'LIVE MEDIA',
	vidIdentTextCh1$1: 'MU-18',
	vidIdentEnaCh1$0: '1',
	vidIdentEnaCh1$1: '1',
}
const requests = []

function statusScript() {
	// Same shape as the real reply: JavaScript that sets form values
	return Object.entries(box)
		.map(([k, v]) => `document.getElementById('videoGeneration:${k}').value = '${v}';`)
		.concat([`document.getElementById('videoGeneration:edhInsertCh1$1').checked = true;`])
		.join('\n')
}

const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://x')
	requests.push(req.url)
	if (url.pathname !== '/cgi-bin/mbServerSide.ccgi') return res.writeHead(404).end()
	const func = url.searchParams.get('func')
	if (func === 'controlChange') {
		box[url.searchParams.get('vControl')] = url.searchParams.get('value')
		return res.end('')
	}
	if (func === 'updateStatus') return res.end(statusScript())
	res.end('')
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port

// ---- fake Companion "self" ---------------------------------------------------
const self = Object.create(MatchboxInstance.prototype)
Object.assign(self, {
	state: {},
	pollTimer: null,
	polling: false,
	lastError: null,
	logs: [],
	statuses: [],
	vars: {},
	log(level, msg) {
		this.logs.push(`${level}: ${msg}`)
	},
	updateStatus(s, m) {
		this.statuses.push(m ? `${s} (${m})` : s)
	},
	setVariableValues(v) {
		Object.assign(this.vars, v)
	},
	checkFeedbacks() {},
	setActionDefinitions(d) {
		this.actions = d
	},
	setFeedbackDefinitions(d) {
		this.feedbacks = d
	},
	setVariableDefinitions(d) {
		this.varDefs = d
	},
	setPresetDefinitions(s, p) {
		this.presetSections = s
		this.presets = p
	},
})

Object.defineProperty(self, 'label', { value: 'matchbox' })

let failures = 0
async function check(name, fn) {
	try {
		await fn()
		console.log(`  ok   ${name}`)
	} catch (err) {
		failures++
		console.log(`  FAIL ${name}\n       ${err.message}`)
	}
}
const lastSet = () => decodeURIComponent(requests.filter((r) => r.includes('controlChange')).at(-1) ?? '')
const run = (id, options) => self.actions[id].callback({ options })
const fb = (id, options) => self.feedbacks[id].callback({ options })

console.log('MatchBox module tests')

await check('parseState reads quoted, unquoted and checked values', () => {
	const s = parseState(
		`document.getElementById("videoGeneration:vidPatternCh1").value = 14;\n` +
			`document.getElementById('videoGeneration:vidIdentTextCh1$0').value = 'LIVE MEDIA';\n` +
			`document.getElementById('videoGeneration:edhInsertCh1$1').checked = false;\n` +
			`document.getElementById('audioGeneration:foo').value = 3;`,
	)
	assert.deepEqual(s, { vidPatternCh1: '14', vidIdentTextCh1$0: 'LIVE MEDIA', edhInsertCh1$1: '0' })
})

await self.init({ host: '127.0.0.1', port, pollInterval: 60000 })
await new Promise((r) => setTimeout(r, 200))

await check('connects and reports OK', () => assert.equal(self.statuses.at(-1), 'ok'))
await check('definitions registered', () => {
	assert.ok(Object.keys(self.actions).length >= 8)
	assert.ok(Object.keys(self.feedbacks).length >= 6)
	assert.ok(Object.keys(self.presets).length >= 80)
})
await check('variables filled from state', () => {
	assert.equal(self.vars.pattern_1, 'SMPTE 219')
	assert.equal(self.vars.output_format, '1080p59')
	assert.equal(self.vars.ident_1_1, 'LIVE MEDIA')
	assert.equal(self.vars.circle, 'GLITS')
})

await check('set pattern sends the same request as the web page', async () => {
	await run('set_pattern', { output: '1', pattern: '1' })
	assert.equal(
		lastSet(),
		'/cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=1&vControl=vidPatternCh1',
	)
	assert.equal(box.vidPatternCh1, '1')
	assert.equal(fb('pattern_is', { output: '1', pattern: '1' }), true)
	assert.equal(fb('pattern_is', { output: '1', pattern: '0' }), false)
})

await check('ident text is URL-encoded and lands on the right line', async () => {
	await run('set_ident_text', { output: '1', line: '1', text: 'MU-18 & B-UNIT' })
	assert.equal(box['vidIdentTextCh1$1'], 'MU-18 & B-UNIT')
})

await check('ident toggle flips on -> off -> on', async () => {
	await run('set_ident_enabled', { output: '1', line: '0', mode: 'toggle' })
	assert.equal(box['vidIdentEnaCh1$0'], '0')
	await run('set_ident_enabled', { output: '1', line: '0', mode: 'toggle' })
	assert.equal(box['vidIdentEnaCh1$0'], '1')
})

await check('ident style only sends fields that change', async () => {
	const before = requests.length
	await run('set_ident_style', { output: '2', line: '3', colour: '6', size: '', position: '85' })
	const sent = requests
		.slice(before)
		.filter((r) => r.includes('controlChange'))
		.map(decodeURIComponent)
	assert.equal(sent.length, 2)
	assert.equal(box['vidIdentColourCh2$3'], '6')
	assert.equal(box['vidIdentPosCh2$3'], '85')
})

await check('circle and raw control', async () => {
	await run('set_circle', { circle: '1' })
	assert.equal(box.circleEna, '1')
	await run('set_raw', { control: 'vidEdgeMarksCh1', value: '1' })
	assert.equal(box.vidEdgeMarksCh1, '1')
	await new Promise((r) => setTimeout(r, 100))
	assert.equal(fb('edge_markers_on', { output: '1' }), true)
	assert.equal(fb('circle_is', { circle: '1' }), true)
})

await check('reports connection failure when the box goes away', async () => {
	await self.destroy()
	await new Promise((r) => server.close(r))
	server.closeAllConnections?.()
	self.start()
	await new Promise((r) => setTimeout(r, 300))
	await self.destroy()
	assert.match(String(self.statuses.at(-1)), /connection_failure/)
})

console.log(failures ? `\n${failures} test(s) failed` : '\nAll tests passed')
process.exit(failures ? 1 : 0)
