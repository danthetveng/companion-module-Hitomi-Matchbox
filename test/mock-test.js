// Runs the module code against a fake MatchBox on localhost.
// The fake box answers the same requests, in the same format, as the real one (web build 4777).
// Usage: npm test
import http from 'node:http'
import assert from 'node:assert/strict'
import MatchboxInstance from '../src/main.js'
import { parseState } from '../src/api.js'

// ---- fake MatchBox -------------------------------------------------------
const video = {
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
	hdrConvTestHdrFormatCh1: '0',
	hdrConvTestColSpaceCh1: '1',
}
const audio = {
	audioIdents: '1',
	toneLength: '4',
	commonIntro: '0',
	identStagger: '0',
	toneLevel: '-2',
	identIntro1: 'Stereo Main',
	identIntro2: 'Stereo C.F.X.',
	identIntro3: '5.1 Main',
	identIntro4: '5.1 C.F.X.',
}
const groups = [1, 1, 2, 2, 3, 3, 3, 3, 3, 3, 4, 4, 4, 4, 4, 4]
for (let c = 0; c < 16; c++) {
	audio[`toneSequence${c}`] = String(12 + c)
	audio[`identText${c}`] = ['left', 'right'][c % 2]
}
const presetNames = ['720P', '1080i', '1080P SDR', '1080P HDR', '', '', '', '']
const presetStore = { 0: { vidPatternCh1: '1' } } // what recalling preset 1 changes
const genlock = { refSource: '1', refFailMode: '4' }
const ref = { locked: true }
const requests = []

const line = (id, v) => `document.getElementById('${id}').value = '${v}';`
const pages = {
	video: () => Object.entries(video).map(([k, v]) => line(`videoGeneration:${k}`, v)),
	audio: () => [
		...Object.entries(audio).map(([k, v]) => line(k, v)),
		// the real box only reports the checked radio button for each channel
		...groups.map((g, c) => `document.getElementById('identGrpSel${c}$${g}').checked = true;`),
	],
	presets: () => presetNames.map((n, i) => line(`presetSetup:presetName$${i}`, n)),
	genlock: () => [
		`document.getElementById('genlockTiming:hTiming$22').value = '0';`,
		`document.getElementById('genlockTiming:opFormat4K').innerHTML = '1080p59';`,
		...Object.entries(genlock).map(([k, v]) => line(`genlockControl:${k}`, v)),
	],
}
// Same shape as the real statusPoll reply for the Genlock page
const genlockStatus = () =>
	[
		`document.getElementById('genlockRefSrc:refStatus').innerHTML = '${ref.locked ? '525i29' : 'Unknown'}';`,
		`document.getElementById('genlockRefSrc:refStatusFrame').innerHTML = 'Unknown';`,
		`document.getElementById('genlockRefSrc:refCompatible').style.backgroundColor = '#29B6FF';`,
		`document.getElementById('genlockRefSrc:refCompatiblehover').title = '${ref.locked ? 'Compatible source detected' : 'No reference detected'}';`,
		`document.getElementById('genlockRefSrc:refCompatiblehover').innerHTML = '&#10004;';`,
		`document.getElementById('genlockRefSrc:refFrameCompatiblehover').title = '';`,
		`document.getElementById('genlockControl:refOutputStatus').innerHTML = '${ref.locked ? 'Locked to genlock source' : 'Freerun - no genlock source'}';`,
	].join('\n')

const server = http.createServer((req, res) => {
	const url = new URL(req.url, 'http://x')
	requests.push(req.url)
	if (url.pathname !== '/cgi-bin/mbServerSide.ccgi') return res.writeHead(404).end()
	const q = Object.fromEntries(url.searchParams)
	if (q.func === 'controlChange') {
		// the Output Format dropdown sends under the alias "opFormat3" and reads back as opFormat4K
		if (q.name === 'videoGeneration' && q.vControl === 'opFormat3') video.opFormat4K = q.value
		else if (q.name === 'videoGeneration') video[q.vControl] = q.value
		else if (q.name === 'presetSetup') presetNames[Number(q.vControl.split('$')[1])] = q.value
		else if (q.name.startsWith('identGrpSel')) groups[Number(q.name.slice(11))] = Number(q.value)
		else audio[q.name] = q.value
		return res.end('')
	}
	if (q.func === 'preset' && q.op === 'load') Object.assign(video, presetStore[q.presetID] ?? {})
	if (q.func === 'preset' && q.op === 'store') presetStore[q.presetID] = { ...video }
	if (q.func === 'updateStatus') return res.end(pages[q.menuName]().join('\n'))
	if (q.func === 'statusPoll' && q.menuName === 'genlock') return res.end(genlockStatus())
	res.end('')
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const port = server.address().port

// ---- fake Companion "self" ---------------------------------------------------
const self = Object.create(MatchboxInstance.prototype)
Object.assign(self, {
	state: {},
	presetNames: {},
	pollTimer: null,
	polling: false,
	pollCount: 0,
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
const settle = () => new Promise((r) => setTimeout(r, 120))
const lastReq = (match) => decodeURIComponent(requests.filter((r) => r.includes(match)).at(-1) ?? '')
const run = async (id, options) => {
	await self.actions[id].callback({ options })
	await settle()
}
const fb = (id, options = {}) => self.feedbacks[id].callback({ options })

console.log('MatchBox module tests')

await check('parseState: quoted/unquoted values, checkboxes, radios, page prefixes', () => {
	const s = parseState(
		`document.getElementById("videoGeneration:vidPatternCh1").value = 14;\n` +
			`document.getElementById('videoGeneration:vidIdentTextCh1$0').value = 'LIVE MEDIA';\n` +
			`document.getElementById('videoGeneration:edhInsertCh1$1').checked = false;\n` +
			`document.getElementById('identGrpSel3$2').checked = true;\n` +
			`document.getElementById('toneLevel').value = -2;\n` +
			`document.getElementById('presetSetup:presetName$0').value = '720P';`,
	)
	assert.equal(s.vidPatternCh1, '14')
	assert.equal(s['vidIdentTextCh1$0'], 'LIVE MEDIA')
	assert.equal(s['edhInsertCh1$1'], '0')
	assert.equal(s.identGrpSel3, '2')
	assert.equal(s.toneLevel, '-2')
	assert.equal(s['presetName$0'], '720P')
})

await self.init({ host: '127.0.0.1', port, pollInterval: 60000 })
await settle()

await check('connects and reports OK', () => assert.equal(self.statuses.at(-1), 'ok'))
await check('definitions registered', () => {
	assert.ok(Object.keys(self.actions).length >= 20, `actions: ${Object.keys(self.actions).length}`)
	assert.ok(Object.keys(self.feedbacks).length >= 14)
	assert.ok(Object.keys(self.presets).length >= 100)
})
await check('variables filled from video, audio and presets', () => {
	assert.equal(self.vars.pattern_1, 'SMPTE 219')
	assert.equal(self.vars.output_format, '1080p59')
	assert.equal(self.vars.ident_1_1, 'LIVE MEDIA')
	assert.equal(self.vars.tone_level, '-20 dBFS')
	assert.equal(self.vars.tone_length, '48s')
	assert.equal(self.vars.audio_idents, 'On')
	assert.equal(self.vars.ch1_tone, 'GLITS A-L')
	assert.equal(self.vars.ch16_tone, 'GLITS H-R')
	assert.equal(self.vars.ch3_group, '2')
	assert.equal(self.vars.intro_1, 'Stereo Main')
	assert.equal(self.vars.preset_1_name, '720P')
	assert.equal(self.vars.preset_4_name, '1080P HDR')
})
await check('preset dropdown shows names from the box', () => {
	const choices = self.actions.preset_load.options[0].choices
	assert.equal(choices[0].label, 'Preset 1: 720P')
	assert.equal(choices[5].label, 'Preset 6')
})

// ---- presets ----
await check('preset recall sends func=preset&op=load&presetID=0', async () => {
	await run('preset_load', { slot: '0' })
	assert.equal(lastReq('func=preset'), '/cgi-bin/mbServerSide.ccgi?func=preset&op=load&presetID=0')
	assert.equal(self.vars.pattern_1, '75% Bars')
})
await check('preset store is skipped unless "Yes, overwrite" is ticked', async () => {
	const before = requests.filter((r) => r.includes('op=store')).length
	await run('preset_store', { slot: '7', confirm: false })
	assert.equal(requests.filter((r) => r.includes('op=store')).length, before)
	await run('preset_store', { slot: '7', confirm: true })
	assert.equal(lastReq('op=store'), '/cgi-bin/mbServerSide.ccgi?func=preset&op=store&presetID=7')
})
await check('preset rename matches the web page request and updates the dropdown', async () => {
	await run('preset_rename', { slot: '4', name: 'PBA 1080i' })
	assert.equal(
		lastReq('presetSetup'),
		'/cgi-bin/mbServerSide.ccgi?func=controlChange&name=presetSetup&value=PBA 1080i&vControl=presetName$4',
	)
	assert.equal(self.vars.preset_5_name, 'PBA 1080i')
	assert.equal(self.actions.preset_load.options[0].choices[4].label, 'Preset 5: PBA 1080i')
})

// ---- video ----
await check('set pattern sends the same request as the web page', async () => {
	await run('set_pattern', { output: '1', pattern: '2' })
	assert.equal(
		lastReq('vidPatternCh1'),
		'/cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=2&vControl=vidPatternCh1',
	)
	assert.equal(fb('pattern_is', { output: '1', pattern: '2' }), true)
})
await check('video ident text and toggle', async () => {
	await run('set_ident_text', { output: '1', line: '1', text: 'MU-18 & B-UNIT' })
	assert.equal(video['vidIdentTextCh1$1'], 'MU-18 & B-UNIT')
	await run('set_ident_enabled', { output: '1', line: '0', mode: 'toggle' })
	assert.equal(video['vidIdentEnaCh1$0'], '0')
})

// ---- audio ----
await check('audio control sends name=<control> with no vControl', async () => {
	await run('audio_tone_level', { level: '-1' })
	assert.equal(lastReq('toneLevel'), '/cgi-bin/mbServerSide.ccgi?func=controlChange&name=toneLevel&value=-1')
	assert.equal(fb('audio_tone_level_is', { level: '-1' }), true)
})
await check('tone level step up/down stays within -24..-16 dBFS', async () => {
	await run('audio_tone_level', { level: 'up' })
	assert.equal(audio.toneLevel, '0')
	audio.toneLevel = '2'
	await self.poll()
	await run('audio_tone_level', { level: 'up' })
	assert.equal(audio.toneLevel, '2')
	await run('audio_tone_level', { level: '-2' })
})
await check('idents / common intro / stagger toggles', async () => {
	await run('audio_idents', { mode: 'toggle' })
	assert.equal(audio.audioIdents, '0')
	assert.equal(fb('audio_idents_on'), false)
	await run('audio_idents', { mode: 'toggle' })
	assert.equal(audio.audioIdents, '1')
	await run('audio_common_intro', { mode: '1' })
	assert.equal(audio.commonIntro, '1')
	await run('audio_ident_stagger', { mode: 'toggle' })
	assert.equal(audio.identStagger, '1')
})
await check('channel tone, ident text, intro group and intro text (Ch.01 = index 0)', async () => {
	await run('audio_channel_tone', { channel: '1', tone: '28' })
	assert.equal(audio.toneSequence0, '28')
	await run('audio_channel_ident', { channel: '16', text: 'right surround' })
	assert.equal(audio.identText15, 'right surround')
	await run('audio_channel_group', { channel: '1', group: '2' })
	assert.equal(lastReq('identGrpSel0'), '/cgi-bin/mbServerSide.ccgi?func=controlChange&name=identGrpSel0&value=2')
	assert.equal(fb('audio_channel_group_is', { channel: '1', group: '2' }), true)
	await run('audio_intro_text', { intro: '3', text: '5.1 Main' })
	assert.equal(audio.identIntro3, '5.1 Main')
})
await check('all channels to 1K, then back to the GLITS layout', async () => {
	await run('audio_range_tone', { from: '1', to: '16', tone: '28' })
	assert.equal(fb('audio_all_tone_is', { tone: '28' }), true)
	await run('audio_range_tone', { from: '16', to: '1', tone: 'glits' })
	assert.equal(audio.toneSequence0, '12')
	assert.equal(audio.toneSequence15, '27')
	assert.equal(self.vars.ch8_tone, 'GLITS D-R')
})
await check('raw control on either page', async () => {
	await run('set_raw', { page: 'audio', control: 'toneLength', value: '2' })
	assert.equal(audio.toneLength, '2')
	await run('set_raw', { page: 'video', control: 'vidEdgeMarksCh1', value: '1' })
	assert.equal(video.vidEdgeMarksCh1, '1')
})

// ---- v0.3: two-press preset, 1K toggle, reference status ----
await check('two-press preset: first press arms, second press recalls', async () => {
	const loads = () => requests.filter((r) => r.includes('op=load')).length
	const before = loads()
	await run('preset_recall_safe', { slot: '1', timeout: 3 })
	assert.equal(loads(), before, 'first press must not recall')
	assert.equal(fb('preset_armed', { slot: '1' }), true)
	assert.equal(fb('preset_armed', { slot: 'any' }), true)
	assert.equal(self.vars.preset_armed, 'P2 1080i')
	await run('preset_recall_safe', { slot: '1', timeout: 3 })
	assert.equal(loads(), before + 1)
	assert.equal(lastReq('op=load'), '/cgi-bin/mbServerSide.ccgi?func=preset&op=load&presetID=1')
	assert.equal(fb('preset_armed', { slot: 'any' }), false)
	assert.equal(self.vars.preset_armed, '')
})
await check('two-press preset: pressing another slot moves the arm, cancel disarms', async () => {
	const loads = () => requests.filter((r) => r.includes('op=load')).length
	const before = loads()
	await run('preset_recall_safe', { slot: '0', timeout: 3 })
	await run('preset_recall_safe', { slot: '2', timeout: 3 })
	assert.equal(loads(), before)
	assert.equal(fb('preset_armed', { slot: '2' }), true)
	assert.equal(fb('preset_armed', { slot: '0' }), false)
	await run('preset_disarm', {})
	assert.equal(fb('preset_armed', { slot: 'any' }), false)
	await run('preset_recall_safe', { slot: '2', timeout: 3 })
	assert.equal(loads(), before, 'after cancel the next press only arms again')
	self.disarm()
})
await check('two-press preset: arm times out', async () => {
	await run('preset_recall_safe', { slot: '3', timeout: 1 })
	assert.equal(fb('preset_armed', { slot: '3' }), true)
	await new Promise((r) => setTimeout(r, 1100))
	assert.equal(fb('preset_armed', { slot: 'any' }), false)
})
await check('1K toggle: on, then back to the exact tones from before', async () => {
	await run('audio_channel_tone', { channel: '5', tone: '2' }) // make the layout non-standard
	const before = Array.from({ length: 16 }, (_, c) => audio[`toneSequence${c}`])
	await run('audio_1k_toggle', {})
	assert.ok(
		Object.keys(audio)
			.filter((k) => k.startsWith('toneSequence'))
			.every((k) => audio[k] === '28'),
	)
	assert.equal(fb('audio_1k_on'), true)
	await run('audio_1k_toggle', {})
	assert.deepEqual(
		Array.from({ length: 16 }, (_, c) => audio[`toneSequence${c}`]),
		before,
	)
	assert.equal(fb('audio_1k_on'), false)
})
await check('1K toggle: falls back to the GLITS layout if nothing was saved', async () => {
	for (let c = 0; c < 16; c++) audio[`toneSequence${c}`] = '28'
	self.savedTones = null
	await self.poll()
	await run('audio_1k_toggle', {})
	assert.equal(audio.toneSequence0, '12')
	assert.equal(audio.toneSequence15, '27')
})
await check('reference status: locked', async () => {
	await self.poll(true)
	assert.equal(fb('ref_locked'), true)
	assert.equal(fb('ref_compatible', { which: 'module' }), true)
	assert.equal(fb('ref_compatible', { which: 'frame' }), false)
	assert.equal(fb('genlock_source_is', { source: '1' }), true)
	assert.equal(self.vars.ref_output_status, 'Locked to genlock source')
	assert.equal(self.vars.ref_locked, 'Yes')
	assert.equal(self.vars.ref_module, '525i29')
	assert.equal(self.vars.ref_module_status, 'Compatible source detected')
	assert.equal(self.vars.ref_frame, 'Unknown')
	assert.equal(self.vars.genlock_source, 'Ref')
	assert.equal(self.vars.genlock_fail_mode, 'Ref (Frame)')
	assert.equal(self.vars.output_format, '1080p59', 'genlock page must not overwrite the format')
})
await check('reference status: lost', async () => {
	ref.locked = false
	await self.poll()
	assert.equal(fb('ref_locked'), false)
	assert.equal(fb('ref_compatible', { which: 'module' }), false)
	assert.equal(self.vars.ref_locked, 'No')
	ref.locked = true
	await self.poll()
})

// ---- v0.4: VALID-CTRL page controls ----
await check('format key needs two presses, then sends vControl=opFormat3', async () => {
	const sends = () => requests.filter((r) => r.includes('opFormat3')).length
	const before = sends()
	await run('format_recall_safe', { format: '14', timeout: 3 })
	assert.equal(sends(), before, 'first press must not change format')
	assert.equal(fb('format_armed', { format: '14' }), true)
	assert.equal(fb('preset_armed', { slot: 'any' }), false, 'a format arm is not a preset arm')
	assert.equal(self.vars.format_armed, '1080i29')
	await run('format_recall_safe', { format: '14', timeout: 3 })
	assert.equal(
		lastReq('opFormat3'),
		'/cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=14&vControl=opFormat3',
	)
	assert.equal(self.vars.output_format, '1080i29')
	assert.equal(fb('format_is', { format: '14' }), true)
})
await check('arming a preset cancels an armed format (and the other way round)', async () => {
	await run('format_recall_safe', { format: '22', timeout: 3 })
	await run('preset_recall_safe', { slot: '0', timeout: 3 })
	assert.equal(fb('format_armed', { format: 'any' }), false)
	assert.equal(fb('preset_armed', { slot: '0' }), true)
	self.disarm()
})
await check('RES dial: scrolling sends nothing, push takes, scrolling back to current clears', async () => {
	const sends = () => requests.filter((r) => r.includes('opFormat3')).length
	const before = sends()
	// current is 1080i29 (14); next in the list is 1080i30 (15), then 1080p23 (16)
	await run('format_pending', { dir: 'next' })
	await run('format_pending', { dir: 'next' })
	assert.equal(sends(), before)
	assert.equal(self.vars.format_pending, '1080p23')
	assert.equal(self.vars.format_next, '1080p23')
	assert.equal(fb('format_pending'), true)
	await run('format_pending', { dir: 'prev' })
	await run('format_pending', { dir: 'prev' })
	assert.equal(self.vars.format_pending, '', 'back on the current format = nothing pending')
	assert.equal(fb('format_pending'), false)
	await run('format_take', {})
	assert.equal(sends(), before, 'take with nothing pending sends nothing')
	await run('format_pending', { dir: 'prev' }) // 1080i29 -> 1080i25 (13)
	await run('format_take', {})
	assert.equal(sends(), before + 1)
	assert.equal(video.opFormat4K, '13')
	assert.equal(self.vars.format_pending, '')
	// put it back to 1080p59 for the rest of the tests
	await self.sendFormat('22')
	await settle()
})
await check('pattern dial steps through the list and wraps', async () => {
	await run('set_pattern', { output: '1', pattern: '15' }) // EBU 3373 BARS, last in the list
	await run('pattern_step', { output: '1', dir: 'next' })
	assert.equal(video.vidPatternCh1, '0', 'wraps to SMPTE 219')
	await run('pattern_step', { output: '1', dir: 'prev' })
	assert.equal(video.vidPatternCh1, '15')
	await run('pattern_step', { output: '1', dir: 'prev' })
	assert.equal(video.vidPatternCh1, '18', 'SMPTE 219 Pyramid comes before EBU 3373 in the box list')
})
await check('HDR format and colour space', async () => {
	await run('set_hdr_format', { output: '1', hdr: '1' })
	assert.equal(
		lastReq('hdrConvTestHdrFormatCh1'),
		'/cgi-bin/mbServerSide.ccgi?func=controlChange&name=videoGeneration&value=1&vControl=hdrConvTestHdrFormatCh1',
	)
	assert.equal(fb('hdr_format_is', { output: '1', hdr: '1' }), true)
	assert.equal(self.vars.hdr_1, 'HLG')
	await run('set_hdr_format', { output: '1', hdr: 'next' })
	assert.equal(video.hdrConvTestHdrFormatCh1, '2')
	await run('set_hdr_format', { output: '1', hdr: 'next' })
	assert.equal(video.hdrConvTestHdrFormatCh1, '0', 'PQ -> SDR wraps')
	await run('set_colour_space', { output: '1', cs: 'toggle' })
	assert.equal(video.hdrConvTestColSpaceCh1, '2')
	assert.equal(self.vars.colour_space_1, '2020')
	assert.equal(fb('colour_space_is', { output: '1', cs: '2' }), true)
	await run('set_colour_space', { output: '1', cs: '1' })
	assert.equal(video.hdrConvTestColSpaceCh1, '1')
})
await check('PRESET dial: scroll picks without recalling, push recalls', async () => {
	const loads = () => requests.filter((r) => r.includes('op=load')).length
	const before = loads()
	await run('preset_pending', { dir: 'next' })
	assert.equal(self.vars.preset_pending, 'P1 720P')
	await run('preset_pending', { dir: 'next' })
	await run('preset_pending', { dir: 'next' })
	assert.equal(self.vars.preset_pending, 'P3 1080P SDR')
	assert.equal(loads(), before)
	await run('preset_take', {})
	assert.equal(lastReq('op=load'), '/cgi-bin/mbServerSide.ccgi?func=preset&op=load&presetID=2')
	assert.equal(self.vars.preset_pending, '')
	await run('preset_take', {})
	assert.equal(loads(), before + 1, 'second push with nothing picked does nothing')
})

await check('reports connection failure when the box goes away', async () => {
	await self.destroy()
	await new Promise((r) => {
		server.close(r)
		server.closeAllConnections?.()
	})
	self.start()
	await new Promise((r) => setTimeout(r, 300))
	await self.destroy()
	assert.match(String(self.statuses.at(-1)), /connection_failure/)
})

console.log(failures ? `\n${failures} test(s) failed` : '\nAll tests passed')
process.exit(failures ? 1 : 0)
