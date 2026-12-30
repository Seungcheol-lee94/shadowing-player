// index.html 과 v2.html 이 같이 쓰는 것. 고치면 두 파일의 common.js?v= 숫자를 올린다
// START, WEEKS 는 engine/plan.json 과 맞춘다
const START = '2026-12-07'
const WEEKS = [
  {n:1,guest:'Sam Altman',topic:'$7 trillion of compute',vid:'jvqFAi7vkBc',a:'1:10:01',b:'1:12:00',tr:'https://lexfridman.com/sam-altman-2-transcript/',
   pts:[['compute is going to be the currency','iz-gonna bi thə CUR-rən-si',"going to → gonna, is와 going이 붙음"],['currency of the future','CUR-rən-sə-thə FU-tʃər','끝 -cy와 of the가 뭉개짐. 강세는 CUR, FU'],['I think','aɪθɪŋk (한 덩어리)','말 시작 버릇말. 빠르게 뭉갬']]},
  {n:2,guest:'Jensen Huang',topic:"NVIDIA's moat",vid:'vif8NQcjVf0',a:'1:15:20',b:'1:17:16',tr:'https://lexfridman.com/jensen-huang-transcript',
   pts:[['single most important property',"SIN-gəl mos' im-POR-tənt",'most 끝 t 탈락, 다음 모음과 연결'],['the install base of our computing platform','IN-stall base əv-ar',"of our → 'əvar'"],['our ecosystem','ar-EE-ko-sis-təm',"our는 'ar'로 짧게"]]},
  {n:3,guest:'Demis Hassabis',topic:'Scaling laws',vid:'-HzgcbRXUK8',a:'1:03:13',b:'1:04:48',tr:'https://lexfridman.com/demis-hassabis-2-transcript/',
   pts:[['a lot more room',"ə-lo' mɔː ruːm",'lot의 t는 목에서 끊김, more의 r 무음'],['So actually','so-AK-chu-li','3음절로 줄어듦'],["I'm not very worried about that","nɒ' veri wʌrid əbau' ðæ'",'끝 t 모두 끊김']]},
  {n:4,guest:'Dario Amodei',topic:'Scaling laws',vid:'ugvHCXCOmm4',a:'0:03:22',b:'0:05:22',tr:'https://lexfridman.com/dario-amodei-transcript/',
   pts:[['I can only describe it','aɪ-kən OWN-li dɪs-KRAɪ-bɪt','can → kən, describe it 연결'],['as it relates to my own experience',"ə-zɪ' rɪ-LEI'-tə",'relates to의 t 하나만'],["but I've",'bə-ɾaɪv',"Flap T: '버라이브'"]]},
  {n:5,guest:'Pieter Levels',topic:'Startup philosophy',vid:'oFtjKbXKqbg',a:'0:02:14',b:'0:04:02',tr:'https://lexfridman.com/pieter-levels-transcript/',
   pts:[['very different than most people',"DIF-rənt ðən mos' PEE-pəl",'different 2음절, most t 탈락'],['in startups, because','in START-ʌps, kəz',"because → 'cuz'"],["it's very rapid",'its VE-ri RA-pɪd','강세 RA, 끝 d 약하게']]},
  {n:6,guest:'Dylan Patel',topic:'Low cost of training',vid:'_1f-o0nqpEI',a:'0:25:16',b:'0:27:16',tr:'https://lexfridman.com/deepseek-dylan-patel-nathan-lambert-transcript/',
   pts:[["There's two main techniques",'ðɛrz TU MEIN tek-NEEKS',"복수 앞에도 there's"],['that they implemented',"ðæ' ðei IM-plə-men-ɪd",'that 끝 t 끊김'],['probably the majority','PRɑ-bli ðə mə-JɔR-ə-ɾi',"probably → 'prolly'"]]},
]
const FUNC = new Set('a an the of to and for in on at is are was were be been it its that this you i we they he she me my our your there what so but or as with have has had do does did can could will would just not no if then than from by about like'.split(' '))

const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
const sec = s => s.split(':').map(Number).reduce((a, x) => a * 60 + x, 0)
const fmt = t => { t = Math.max(0, Math.round(t)); const h = Math.floor(t / 3600), m = Math.floor(t % 3600 / 60), s = t % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0') }
const fmt1 = t => { t = Math.max(0, t); const w = Math.floor(t); return fmt(w) + '.' + Math.floor((t - w) * 10) }

// 저장은 이 브라우저에만. 스크립트·문장 시간은 두 화면이 이 키를 같이 쓴다
const KEY = 'shadow-player-v1'

// ---------- 받아쓰기 채점: 단어 LCS ----------
// gonna·wanna처럼 들린 대로 적은 것도 맞게 친다
const SPOKEN = { gonna: 'going to', wanna: 'want to', gotta: 'got to', kinda: 'kind of', cuz: 'because', "'cause": 'because', 'ok': 'okay' }
const words = s => s.toLowerCase().replace(/[’‘]/g, "'").replace(/'cause\b|\b(?:gonna|wanna|gotta|kinda|cuz|ok)\b/g, w => SPOKEN[w]).replace(/[^a-z0-9'\s-]/g, ' ').replace(/-/g, ' ').split(/\s+/).filter(Boolean)
function grade(ref, hyp) {
  const R = words(ref), H = words(hyp)
  const n = R.length, m = H.length
  const dp = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1))
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) dp[i][j] = R[i] === H[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1])
  const hit = new Array(n).fill(false)
  let i = 0, j = 0
  while (i < n && j < m) { if (R[i] === H[j]) { hit[i] = true; i++; j++ } else if (dp[i + 1][j] >= dp[i][j + 1]) i++; else j++ }
  const missed = R.filter((w, k) => !hit[k])
  return { R, hit, pct: n ? Math.round(dp[0][0] / n * 100) : 0, ok: dp[0][0], n, funcMiss: missed.filter(w => FUNC.has(w)).length, contMiss: missed.filter(w => !FUNC.has(w)) }
}

// ---------- 대본 자동으로 가져오기 ----------
// 글은 폰이 lexfridman.com 공식 대본에서 바로 받고(저장소에 두지 않는다), 시각은 sync.js 숫자를 쓴다
const readS = () => { try { return JSON.parse(localStorage.getItem(KEY) || '{}') || {} } catch (e) { return {} } }
const patchS = fn => { const s = readS(); fn(s); try { localStorage.setItem(KEY, JSON.stringify(s)) } catch (e) {} }
const isAuto = n => readS()['w' + n]?.auto === SYNC_V

// 26단어가 넘는 문장은 쉬는 자리(길게 쉼 > 쉼표 > 이음말 앞)에서 나눈다
function splitLong(ws) {
  if (ws.length <= 26) return [ws]
  let best = 0, at = 0
  for (let k = 6; k <= ws.length - 6; k++) {
    const v = Math.min(1.2, Math.max(0, ws[k].s - ws[k - 1].e)) + (/[,;:…—]$/.test(ws[k - 1].w) ? 0.4 : 0)
      + (/^(and|but|because|so|which|that|if|when|where|or|then)$/i.test(ws[k].w) ? 0.2 : 0) - Math.abs(k / ws.length - 0.5) * 0.5
    if (!at || v > best) { best = v; at = k }
  }
  return [...splitLong(ws.slice(0, at)), ...splitLong(ws.slice(at))]
}
// 공식 대본 HTML + 시각 → { sents: 구간 문장, more: 뒤 1분 문장(D4 받아쓰기), more2: 그다음 1분(D6 받아쓰기) }. 글자 수가 하나라도 다르면(대본이 고쳐짐) null
function buildSents(n, htmlText) {
  const a = sec(WEEKS[n - 1].a), M = SYNC[n].length / 3, M2 = M + MORE[n][0].length / 3, T = [...SYNC[n], ...MORE[n][0], ...MORE[n][1]], N = T.length / 3, ws = []
  for (const g of new DOMParser().parseFromString(htmlText, 'text/html').querySelectorAll('.ts-segment')) {
    const pick = c => g.querySelector('.ts-' + c)?.textContent || ''
    const m = pick('timestamp').match(/\d+(?::\d+)+/)
    if (!m || sec(m[0]) < a) continue
    pick('text').trim().split(/\s+/).filter(Boolean).forEach((w, i) => ws.push({ w, who: i ? '' : pick('name').trim(), cut: !i }))
    if (ws.length >= N) break
  }
  if (ws.length < N) return null
  ws.length = N
  for (let k = 0; k < N; k++) {
    if (ws[k].w.length !== T[k * 3]) return null
    ws[k].s = a + T[k * 3 + 1] / 100; ws[k].e = a + T[k * 3 + 2] / 100
    ws[k].w = ws[k].w.replace(/[’‘]/g, "'").replace(/[“”]/g, '"')
  }
  const groups = []
  ws.forEach((x, k) => { if (!k || k === M || k === M2 || x.cut || /[.?!]["')]?$/.test(ws[k - 1].w)) groups.push([]); groups[groups.length - 1].push(x) })
  const r2 = v => Math.round(v * 100) / 100
  const parts = groups.flatMap(splitLong)
  let who = ''
  const all = parts.map((g, i) => {
    who = g[0].who || who
    const s = g[0].s, e = g[g.length - 1].e
    const before = i ? parts[i - 1][parts[i - 1].length - 1].e : s - 1, after = i + 1 < parts.length ? parts[i + 1][0].s : e + 1
    return {
      start: r2(s), from: r2(s - Math.min(0.2, Math.max(0.05, s - before))),   // 앞 문장 끝소리가 섞이지 않게
      end: r2(Math.max(e + 0.12, Math.min(e + 0.35, after))),                  // 끝소리가 잘리지 않게
      text: g.map(x => x.w).join(' '), who: g[0] === ws[M] || g[0] === ws[M2] ? who : g[0].who, ws: g.map(x => r2(x.s)),
    }
  })
  const cut = parts.findIndex(g => g[0] === ws[M]), cut2 = parts.findIndex(g => g[0] === ws[M2])
  return { sents: all.slice(0, cut), more: all.slice(cut, cut2), more2: all.slice(cut2) }
}
// 이 주차 문장을 채운다. 이미 최신이면 아무것도 하지 않는다. 돌려주는 값: 'ok' | 'same' | 'changed' | 'offline'
const loading = {}
function loadScript(n, force) {
  if (!force && isAuto(n)) return Promise.resolve('same')
  return loading[n] ||= (async () => {
    try {
      const slug = WEEKS[n - 1].tr.replace(/\/$/, '').split('/').pop()
      const r = await fetch(`https://lexfridman.com/wp-json/wp/v2/posts?slug=${slug}&_fields=content`, { signal: AbortSignal.timeout(30000) })
      const got = buildSents(n, (await r.json())[0].content.rendered)
      if (!got) return 'changed'
      // 시간 자료만 새로워진 것이면 맞춰 둔 '자막 전체' 값은 이어 간다
      const keep = force ? 0 : readS()['w' + n]?.shift || 0
      patchS(s => {
        const d = s['w' + n] ||= { raw: '', sents: [], dict: '', und: null, sum: '' }
        if (d.sents.length && !d.auto) d.old = d.sents   // 직접 붙여 넣고 맞춘 문장은 따로 남긴다
        d.sents = got.sents; d.more = got.more; d.more2 = got.more2; d.auto = SYNC_V; d.shift = 0
      })
      if (keep) shiftWeek(n, keep)
      return 'ok'
    } catch (e) { return 'offline' } finally { delete loading[n] }
  })()
}
const SCRIPT_MSG = { ok: '대본을 불러왔어요', changed: '공식 대본이 바뀌어서 시간을 다시 맞춰야 해요. 선생님께 알려 주세요', offline: '대본을 못 불러왔어요. 인터넷을 확인하고 다시 눌러 주세요' }
// 주차 전체를 조금 당기거나 미룬다
const shiftWeek = (n, by) => patchS(s => {
  const d = s['w' + n]; if (!d) return
  d.shift = Math.round(((d.shift || 0) + by) * 100) / 100
  ;[...d.sents, ...(d.more || []), ...(d.more2 || [])].forEach(x => { for (const k of ['start', 'from', 'end']) if (x[k] != null) x[k] = +(x[k] + by).toFixed(2); if (x.ws) x.ws = x.ws.map(v => +(v + by).toFixed(2)) })
})
