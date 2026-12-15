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
