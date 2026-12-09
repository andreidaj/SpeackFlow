import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { content, lessonById } from '../content'
import type { Diff, Lesson, Word } from '../content/types'
import { getS } from '../state/store'
import { botName, withBot } from '../state/logic'
import { Feedback, FixList, FlipWord, GramMoreBox, MicButton, Options, Rich } from '../ui/common'
import { gradeOf, grammarCheck, IV, lev, LINK, LINK2, norm, shuffle, tidy } from '../lib/util'
import { hush, say, useDictation } from '../lib/speech'
import { ai } from '../ai'
import type { Info, Run, Step } from './run'

export interface StepProps {
  run: Run
  step: Step
  l: Lesson
  D: Diff
  mark: (ok: boolean, info: Info | null) => void
  next: () => void
}

type FB = { ok: boolean; body: ReactNode; why?: ReactNode } | null

/* ---------- cuvinte: alegi traducerea ---------- */
export function WordStep({ step, l, D, mark, next }: StepProps) {
  const [en, ro] = step.w!
  const opts = useMemo(() => [ro, ...shuffle(l.words.filter((w) => w[1] !== ro)).slice(0, D.opts).map((w) => w[1])], [en]) // eslint-disable-line react-hooks/exhaustive-deps
  const [fb, setFb] = useState<FB>(null)
  useEffect(() => say(en, D.rate), [en, D.rate])
  return (
    <>
      <span className="tag">Ce înseamnă în română?</span>
      <FlipWord front={en} back={ro} flipped={!!fb} />
      <button className="say" onClick={() => say(en, D.rate)}>
        ▶ Ascultă
      </button>
      <Options
        two
        options={opts}
        correct={ro}
        onDone={(ok, y) => {
          const other = l.words.find((w) => w[1] === y)
          const why = ok ? '' : `Ai ales „${y}”, care în engleză se spune „${other ? other[0] : '?'}”. „${en}” înseamnă „${ro}”. Ca să-l ții minte, spune-l într-o propoziție despre tine.`
          mark(ok, { q: `Ce înseamnă „${en}”?`, your: y, right: ro, why })
          setFb({
            ok,
            body: (
              <>
                <mark>{en}</mark> = {ro}
              </>
            ),
            why,
          })
        }}
      />
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- cuvinte: scrii în engleză ---------- */
export function WriteStep({ step, l, D, mark, next }: StepProps) {
  const [en, ro] = step.w!
  const [v, setV] = useState('')
  const [fb, setFb] = useState<FB>(null)
  const check = () => {
    if (!v.trim() || fb) return
    const y = norm(v).replace(/^to /, ''),
      r = norm(en).replace(/^to /, ''),
      d = lev(y, r),
      typo = d === 1 && r.length > 4,
      ok = y === r || typo
    say(en, D.rate)
    const other = (Object.entries(getS().learned) as Word[]).concat(l.words).find(([e]) => norm(e) === y && e !== en)
    const why = ok
      ? typo
        ? `Ți-am acceptat răspunsul, dar ai o greșeală de scriere: ai scris „${v}”, corect e „${en}”.`
        : ''
      : other
        ? `„${v}” este un cuvânt real, dar înseamnă „${other[1]}”. Pentru „${ro}” se spune „${en}”.`
        : d <= 2
          ? `Ai fost foarte aproape, e doar o greșeală de scriere. Compară literă cu literă: tu ai scris „${v}”, corect e „${en}”.`
          : `Pentru „${ro}” se spune „${en}”. Scrie-l o dată și spune-l de trei ori cu voce tare: așa îl reții mai ușor.`
    mark(ok, { q: `Scrie în engleză: „${ro}”`, your: v, right: en, why })
    setFb({
      ok,
      body: (
        <>
          {ro} = <mark>{en}</mark>
        </>
      ),
      why,
    })
  }
  return (
    <>
      <span className="tag">Scrie în engleză</span>
      <div className="big">{ro}</div>
      <input
        type="text"
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        placeholder="Scrie traducerea…"
        value={v}
        disabled={!!fb}
        onChange={(e) => setV(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && check()}
      />
      <div className="row">
        <button className="go" disabled={!!fb} onClick={check}>
          Verifică
        </button>
      </div>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- propoziții: aranjezi cuvintele ---------- */
export function TilesStep({ step, l, D, mark, next }: StepProps) {
  const [ro, en] = step.s!
  const words = en.split(' ')
  const [pool, setPool] = useState(() => {
    const extra = shuffle(
      l.sent
        .filter((x) => x[1] !== en)
        .flatMap((x) => x[1].split(' '))
        .filter((w) => !words.includes(w)),
    )
      .filter((w, i, a) => a.indexOf(w) === i)
      .slice(0, D.extra)
    return shuffle([...words, ...extra].map((w, i) => ({ w, i })))
  })
  const [ans, setAns] = useState<{ w: string; i: number }[]>([])
  const [fb, setFb] = useState<FB>(null)
  const check = () => {
    if (!ans.length || fb) return
    const y = ans.map((t) => t.w),
      ok = norm(y.join(' ')) === norm(en)
    say(en, D.rate)
    let why = ''
    if (!ok) {
      const yl = y.map((w) => w.toLowerCase()),
        rl = words.map((w) => w.toLowerCase()),
        miss = rl.filter((w) => !yl.includes(w)),
        add = yl.filter((w) => !rl.includes(w)),
        r: string[] = [],
        subj = ['i', 'she', 'he', 'we', 'they', 'you', 'it']
      if (miss.some((w) => subj.includes(w)))
        r.push(`Lipsește subiectul („${miss.find((w) => subj.includes(w))}”). În română poți spune doar „Mănânc”, dar în engleză trebuie să spui mereu cine face acțiunea.`)
      else if (miss.length) r.push(`Lipsesc cuvintele: ${miss.map((w) => `„${w}”`).join(', ')}.`)
      if (add.length) r.push(`Ai pus cuvinte în plus: ${add.map((w) => `„${w}”`).join(', ')}. Ele nu apar în propoziția din română.`)
      if (!miss.length && !add.length) r.push('Ai ales cuvintele bune, dar ordinea e greșită. În engleză ordinea e fixă: întâi cine (I, she), apoi ce face (verbul), apoi restul.')
      why = r.join(' ')
    }
    mark(ok, { q: `Tradu: „${ro}”`, your: y.join(' '), right: en, why })
    setFb({ ok, body: <mark>{en}.</mark>, why })
  }
  return (
    <>
      <span className="tag">Tradu în engleză</span>
      <div className="mid">{ro}</div>
      <div className="tiles ans">
        {ans.map((t) => (
          <button
            key={t.i}
            disabled={!!fb}
            onClick={() => {
              setAns(ans.filter((x) => x !== t))
              setPool([...pool, t])
            }}
          >
            {t.w}
          </button>
        ))}
      </div>
      <div className="tiles">
        {pool.map((t) => (
          <button
            key={t.i}
            disabled={!!fb}
            onClick={() => {
              setPool(pool.filter((x) => x !== t))
              setAns([...ans, t])
            }}
          >
            {t.w}
          </button>
        ))}
      </div>
      <div className="row">
        <button className="go" disabled={!!fb} onClick={check}>
          Verifică
        </button>
      </div>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- regula de gramatică ---------- */
export function RuleStep({ l, next }: StepProps) {
  return (
    <>
      <span className="tag">Regula de azi</span>
      <h2 style={{ fontSize: 'clamp(24px,4.4vw,32px)', marginBottom: 12 }}>{l.gram.name}</h2>
      <Rich as="p" className="mid" html={l.gram.rule} />
      <GramMoreBox lessonId={l.id} />
      <div className="row">
        <button className="go" autoFocus onClick={next}>
          Am înțeles, să exersez
        </button>
      </div>
    </>
  )
}

/* ---------- gramatică: completezi golul ---------- */
export function GramStep({ step, l, mark, next }: StepProps) {
  const [q, a, o, w, tr] = step.q!
  const [fb, setFb] = useState<FB>(null)
  const [pre, post] = q.split('___')
  return (
    <>
      <span className="tag">Completează · {l.gram.name}</span>
      <div className="mid">
        {pre}
        <b>____</b>
        {post}
      </div>
      <Options
        options={o}
        correct={a}
        onDone={(ok, y) => {
          const why = ok ? '' : w || content().why[q] || ''
          mark(ok, { q: q.replace('___', '____'), your: q.replace('___', y), right: q.replace('___', a), why, topic: l.gram.name })
          setFb({
            ok,
            body: (
              <>
                <i>
                  {pre}
                  <mark>{a}</mark>
                  {post}
                </i>
                {tr && <span className="tr">În română: {tr}</span>}
              </>
            ),
            why: ok ? '' : why + ` Tu ai ales „${y}”.`,
          })
        }}
      />
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- audio: asculți întrebarea ---------- */
export function ListenStep({ step, l, D, mark, next }: StepProps) {
  const [q, a, wrong, w] = step.q!
  const [show, setShow] = useState(false)
  const [fb, setFb] = useState<FB>(null)
  useEffect(() => say(q, D.rate), [q, D.rate])
  return (
    <>
      <span className="tag">Ascultă întrebarea și alege răspunsul potrivit</span>
      <div className="row" style={{ marginTop: 4 }}>
        <button className="say" onClick={() => say(q, D.rate)}>
          ▶ Ascultă întrebarea
        </button>
        {D.text === 'btn' ? (
          <button className="ghost" onClick={() => setShow(true)}>
            Arată textul
          </button>
        ) : (
          <span className="note">La nivelul {l.lv} textul apare doar după ce răspunzi.</span>
        )}
      </div>
      <div className="mid" hidden={!show && !fb} style={{ marginTop: 12 }}>
        {q}
      </div>
      <Options
        options={[a, ...wrong]}
        correct={a}
        onDone={(ok, y) => {
          const why = ok ? '' : (w || content().why[q] || '') + ` Răspunsul ales de tine („${y}”) nu răspunde la ce s-a întrebat.`
          mark(ok, { q: `Audio: „${q}”`, your: y, right: a, why })
          setFb({
            ok,
            body: (
              <>
                Întrebarea a fost: <i>{q}</i>
              </>
            ),
            why,
          })
        }}
      />
      <p className="note">Dacă nu se aude nimic, verifică volumul{D.text === 'btn' ? ' sau apasă „Arată textul”' : ''}.</p>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- tradu singur: din română în engleză, scris sau vorbit ---------- */
/** Cât de aproape e răspunsul de propoziția corectă: cuvintele comune, în ordine (0-1). */
function closeness(a: string, b: string) {
  const A = norm(a).split(' ').filter(Boolean),
    B = norm(b).split(' ').filter(Boolean)
  if (!A.length || !B.length) return 0
  const L = Array.from({ length: A.length + 1 }, () => Array(B.length + 1).fill(0))
  for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1])
  return (2 * L[0][0]) / (A.length + B.length)
}
export function TransStep({ step, D, mark, next }: StepProps) {
  const [ro, en] = step.s!
  const [v, setV] = useState('')
  const [fb, setFb] = useState<FB>(null)
  const check = () => {
    const y = tidy(v)
    if (!y || fb) return
    const c = closeness(y, en),
      ok = c >= 0.85
    say(en, D.rate)
    const miss = norm(en)
        .split(' ')
        .filter((w) => !norm(y).split(' ').includes(w)),
      why = ok
        ? c < 1
          ? 'Aproape identic. Compară cu varianta de mai sus.'
          : ''
        : miss.length
          ? `Îți lipsesc: ${miss.map((w) => `„${w}”`).join(', ')}. Ascultă varianta corectă și repet-o.`
          : 'Ai cuvintele bune, dar ordinea diferă. În engleză: cine, ce face, apoi restul.'
    mark(ok, ok ? null : { q: `Tradu: „${ro}”`, your: y, right: en, why })
    setFb({ ok, body: <mark>{tidy(en)}</mark>, why })
  }
  return (
    <>
      <span className="tag">Tradu singur în engleză</span>
      <div className="mid">{ro}</div>
      <p className="sub">Scrie traducerea sau apasă pe microfon și spune-o.</p>
      <div className="row">
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="sentences"
          placeholder="Traducerea în engleză…"
          style={{ flex: '1 1 220px' }}
          value={v}
          disabled={!!fb}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && check()}
        />
        {!fb && <MicButton value="" onChange={setV} />}
        <button className="go" disabled={!!fb || !v.trim()} onClick={check}>
          Verifică
        </button>
      </div>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- completează cuvântul lipsă (în engleză) ---------- */
const SMALL = new Set(['the', 'a', 'an', 'to', 'of', 'in', 'on', 'at', 'and', 'is', 'are', 'am', 'i', 'you', 'he', 'she', 'it', 'we', 'they', 'my', 'your'])
export function GapStep({ step, D, mark, next }: StepProps) {
  const [ro, en] = step.s!
  const words = en.split(' ')
  // ascundem un cuvânt important (nu „the”, „a”, „I”…), de preferat cel mai lung
  const [gi] = useState(() => {
    const c = words.map((w, i) => [w, i] as const).filter(([w]) => !SMALL.has(w.toLowerCase()) && w.length > 2)
    const pool = c.length ? c : words.map((w, i) => [w, i] as const)
    return pool.sort((a, b) => b[0].length - a[0].length)[Math.floor(Math.random() * Math.min(2, pool.length))][1]
  })
  const right = words[gi]
  const [v, setV] = useState('')
  const [fb, setFb] = useState<FB>(null)
  const check = () => {
    const y = v.trim()
    if (!y || fb) return
    const ok = norm(y) === norm(right) || (right.length > 5 && lev(norm(y), norm(right)) === 1)
    say(en, D.rate)
    const why = ok ? (norm(y) !== norm(right) ? `Atenție la scriere: „${right}”.` : '') : `Cuvântul care lipsea e „${right}”.`
    mark(ok, ok ? null : { q: `Completează: „${words.map((w, i) => (i === gi ? '___' : w)).join(' ')}”`, your: y, right, why })
    setFb({ ok, body: <mark>{tidy(en)}</mark>, why })
  }
  return (
    <>
      <span className="tag">Completează cuvântul lipsă</span>
      <div className="mid">
        {words.map((w, i) =>
          i === gi ? (
            <span key={i}>
              <span className="gapw">{fb ? right : right[0] + '…'}</span>{' '}
            </span>
          ) : (
            <span key={i}>{w} </span>
          ),
        )}
      </div>
      <p className="sub">În română: {ro}</p>
      <div className="row">
        <input
          type="text"
          autoComplete="off"
          autoCapitalize="none"
          placeholder="Cuvântul lipsă, în engleză…"
          style={{ flex: '1 1 200px' }}
          value={v}
          disabled={!!fb}
          onChange={(e) => setV(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && check()}
        />
        <button className="go" disabled={!!fb || !v.trim()} onClick={check}>
          Verifică
        </button>
      </div>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

/* ---------- conversația cu asistentul (implicit „Max”) ---------- */
type Msg = { id: number; cls: '' | 'me' | 'tip'; node: ReactNode }
export function ConvStep({ run, step, l, D, mark, next }: StepProps) {
  const turns = step.turns!.map((t) => [withBot(t[0]), ...t.slice(1)] as typeof t)
  const N = botName()
  const [j, setJ] = useState(0)
  // ordinea întrebărilor; în conversația vocală, cele greșite se reiau la final
  const queue = useRef(turns.map((_, i) => i))
  const firstPass = turns.length
  const cur = queue.current[j] ?? 0
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [v, setV] = useState('')
  const [wait, setWait] = useState(false)
  const [hints, setHints] = useState<Record<number, boolean>>({})
  const idRef = useRef(0)
  const add = (cls: Msg['cls'], node: ReactNode) => {
    const id = ++idRef.current
    setMsgs((m) => [...m, { id, cls, node }])
    return id
  }
  const drop = (id: number) => setMsgs((m) => m.filter((x) => x.id !== id))
  // Mod vocal automat: Max pune întrebarea, microfonul pornește singur, iar după o pauză scurtă răspunsul se trimite.
  const d = useDictation()
  const [auto, setAuto] = useState(() => localStorage.getItem('speakflow-auto-voice') !== '0')
  const autoOn = auto && d.supported
  const autoRef = useRef(autoOn)
  autoRef.current = autoOn
  const [listening, setListening] = useState(false)
  const silence = useRef<ReturnType<typeof setTimeout>>(undefined)
  const alive = useRef(true)
  // în modul automat detaliile vin la final, toate odată
  const report = useRef<{ bot: string; text: string; score: number; body: ReactNode }[]>([])
  useEffect(() => {
    alive.current = true
    return () => {
      alive.current = false
      clearTimeout(silence.current)
      hush()
    }
  }, [])
  const skip = useRef(false)
  const listen = () => {
    if (!d.supported || !alive.current) return
    run.voice = true
    skip.current = false
    let heard = ''
    setV('')
    setListening(true)
    d.start(
      (t) => {
        heard = t
        setV(t)
        clearTimeout(silence.current)
        silence.current = setTimeout(() => d.stop(), 2200)
      },
      (fin) => {
        clearTimeout(silence.current)
        setListening(false)
        if (!alive.current || skip.current) return
        const t = (fin || heard).trim()
        if (!t) return
        if (autoRef.current) sendRef.current(t)
        else setV(tidy(t))
      },
    )
  }
  const ask = (k: number) => say(turns[k][0], D.rate, () => autoRef.current && alive.current && listen())
  const asked = useRef(-1)
  useEffect(() => {
    if (j >= queue.current.length || asked.current === j) return
    asked.current = j
    if (j === firstPass)
      add(
        'tip',
        <>
          <b>Hai să reluăm întrebările la care n-a mers.</b> Ascultă din nou și încearcă încă o dată.
        </>,
      )
    add('', cur)
    ask(cur)
  }, [j]) // eslint-disable-line react-hooks/exhaustive-deps
  const toggleAuto = () => {
    const n = !auto
    setAuto(n)
    localStorage.setItem('speakflow-auto-voice', n ? '1' : '0')
    if (!n) {
      autoRef.current = false
      d.stop()
      hush()
    }
  }
  const endRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [msgs])

  // câte încercări s-au folosit la întrebarea curentă (la un răspuns „Rău” primești încă o șansă)
  const [tries, setTries] = useState(0)
  const [retry, setRetry] = useState(false)
  const [stuck, setStuck] = useState(false)
  const last = useRef({ text: '', why: '' })
  const advance = () => {
    setRetry(false)
    setTries(0)
    setTimeout(() => setJ((x) => x + 1), 500)
  }

  const send = async (said?: string) => {
    const text = tidy(said ?? v)
    if (!text || wait || j >= queue.current.length) return
    setV('')
    setWait(true)
    setRetry(false)
    const [bot, hint, kw, model] = turns[cur],
      low = ' ' + norm(text) + ' '
    add('me', text)
    LINK.forEach((w) => {
      if (low.includes(' ' + w + ' ')) run.linkUsed.add(w)
    })
    const words = text.split(/\s+/).length,
      on = kw.some((k) => low.includes(k)) || (/^\s*where\b/i.test(bot.split(/[.!]\s+/).pop() || '') && / (at|in|to|on) /.test(low)),
      linked = !D.link || LINK2.some((w) => low.includes(' ' + w + ' '))
    let score: number | null = null,
      why: string[] = [],
      body: ReactNode = null
    if (ai().available()) {
      const th = add('tip', `${N} se gândește…`)
      try {
        const e = await ai().evalAnswer(l.lv, bot, text, `Topic: ${l.title}. Hint given to the learner: ${hint}`)
        score = Math.max(0, Math.min(10, Math.round(e.score)))
        if (words < D.minW) {
          why.push(`La nivelul ${l.lv} răspunsul trebuie să aibă cel puțin ${D.minW} cuvinte.`)
          score = Math.min(score, 6)
        }
        if (!linked) {
          why.push('Leagă ideile cu un cuvânt ca because, so, but sau however.')
          score = Math.min(score, 8)
        }
        const extra = [...why]
        why.push(...e.fixes.map((f) => `„${f.wrong}” → „${f.right}”: ${f.why}`))
        body = (
          <>
            {e.good}
            {e.fixes.length > 0 && <FixList fx={e.fixes} />}
            {extra.length > 0 && (
              <ul className="wl">
                {extra.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            )}
            <div>
              Variantă mai bună: <mark>{e.better || model}</mark>
            </div>
          </>
        )
      } catch {
        score = null
      }
      drop(th)
    }
    if (score === null) {
      // fără Claude: o notă aproximativă din verificările simple
      const gram = grammarCheck(text)
      why = [...gram]
      let s = 10 - Math.min(6, gram.length * 2)
      if (words < D.minW) {
        why.push(`La nivelul ${l.lv} răspunsul trebuie să aibă cel puțin ${D.minW} cuvinte. Dezvoltă ideea: spune și de ce sau dă un exemplu.`)
        s -= 3
      }
      if (!linked) {
        why.push('La acest nivel leagă ideile între ele: folosește un cuvânt ca because, so, but, however sau when.')
        s -= 2
      }
      if (!on) {
        why.push(`Poți răspunde mai direct la întrebare. ${hint}`)
        s -= 2
      }
      score = Math.max(1, s)
      body = (
        <>
          {why.length > 0 && (
            <ul className="wl">
              {why.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          )}
          <div>
            {why.length ? 'Exemplu' : 'Un alt mod de a spune'}: <mark>{model}</mark>
          </div>
        </>
      )
    }
    const g = gradeOf(score)
    if (autoRef.current) {
      // conversație fluentă: doar nota acum, explicațiile la final, fără a doua încercare
      report.current.push({ bot, text, score, body })
      const ok = score >= 5
      // greșit prima dată: mergem mai departe, iar întrebarea se reia la final
      const redo = !ok && j < firstPass
      if (redo) queue.current.push(cur)
      add(
        'tip',
        <>
          <b className={'grade ' + g.cls}>
            {g.label} · {score}/10
          </b>{' '}
          <span className="note">{redo ? 'Revenim la întrebarea asta la final.' : ok ? 'Explicațiile le primești la final.' : 'Tot n-a mers. Mai încearcă sau sari peste, dar pierzi punctele întrebării.'}</span>
        </>,
      )
      setWait(false)
      if (!ok && !redo) {
        // tot greșit la reluare: mai încerci sau sari peste și pierzi punctele întrebării
        last.current = { text, why: why.join(' ') }
        setStuck(true)
        return
      }
      if (!redo) mark(ok, ok ? null : { q: `${N}: „${bot}”`, your: text, right: model, why: why.join(' ') || 'Răspunsul poate fi mai complet.' })
      advance()
      return
    }
    const again = score < 5 && tries === 0
    add(
      'tip',
      <>
        <b className={'grade ' + g.cls}>
          {g.label} · {score}/10
        </b>{' '}
        {body}
        {again && <div className="again">Mai ai o încercare: scrie din nou răspunsul, ținând cont de corecturi.</div>}
      </>,
    )
    setWait(false)
    if (again) {
      last.current = { text, why: why.join(' ') }
      setTries(1)
      setRetry(true)
      return
    }
    const ok = score >= 5
    mark(ok, ok ? null : { q: `${N}: „${bot}”`, your: text, right: model, why: why.join(' ') || 'Răspunsul poate fi mai complet.' })
    advance()
  }
  const sendRef = useRef(send)
  sendRef.current = send
  const done = j >= queue.current.length && !wait

  return (
    <>
      <span className="tag">Conversație cu {N} · subiect: {l.title}</span>
      {d.supported && !done && (
        <label className="showtxt" style={{ margin: '6px 0' }}>
          <input type="checkbox" checked={auto} onChange={toggleAuto} /> Conversație vocală: {N} vorbește, tu răspunzi, microfonul pornește singur
        </label>
      )}
      <div className="chat">
        {msgs.map((m) =>
          typeof m.node === 'number' ? (
            <div key={m.id} className="msg">
              <b>{N}:</b> {turns[m.node][0]}{' '}
              <button className="ghost tiny" aria-label="Ascultă" onClick={() => say(turns[m.node as number][0], D.rate)}>
                ▶
              </button>
              {D.hint === 'show' || hints[m.node] ? (
                <span className="hint">{turns[m.node][1]}</span>
              ) : (
                <button className="ghost tiny" onClick={() => setHints({ ...hints, [m.node as number]: true })}>
                  Indiciu
                </button>
              )}
            </div>
          ) : (
            <div key={m.id} className={'msg ' + m.cls}>
              {m.node}
            </div>
          ),
        )}
        {listening && <div className="msg me live">{v || '…'}</div>}
        <div ref={endRef} />
      </div>
      {done && report.current.length > 0 && (
        <div className="fb ok">
          <b>Feedback de la {N}</b>
          {report.current.map((r, i) => (
            <div key={i} className="repitem">
              <p>
                <b>{N}:</b> {r.bot}
                <br />
                <b>Tu:</b> {r.text}
              </p>
              {r.body}
            </div>
          ))}
        </div>
      )}
      {autoOn && !done && stuck && (
        <div className="row">
          <button
            className="go"
            onClick={() => {
              setStuck(false)
              ask(cur)
            }}
          >
            ↻ Mai încerc o dată
          </button>
          <button
            className="ghost"
            onClick={() => {
              const [bot, , , model] = turns[cur]
              mark(false, { q: `${N}: „${bot}”`, your: last.current.text, right: model, why: last.current.why || 'Răspunsul poate fi mai complet.' })
              setStuck(false)
              advance()
            }}
          >
            Sari peste (pierzi punctele)
          </button>
        </div>
      )}
      {autoOn && !done && !stuck && (
        <div className="row">
          {listening ? (
            <button className="go big3d" onClick={() => d.stop()}>
              ■ Am terminat
            </button>
          ) : (
            !wait && (
              <button className="go" onClick={listen}>
                ● Vorbește
              </button>
            )
          )}
          <button
            className="glassbtn"
            disabled={wait}
            onClick={() => {
              skip.current = true
              d.stop()
              ask(cur)
            }}
          >
            ↻ Repetă întrebarea
          </button>
          <button className="ghost" onClick={toggleAuto}>
            ⏸ Pauză (scriu eu)
          </button>
        </div>
      )}
      {autoOn && !done && d.error && <p className="micnote err">{d.error}</p>}
      <div className="row">
        {done ? (
          <button className="go" autoFocus onClick={next}>
            Termină lecția
          </button>
        ) : autoOn ? null : (
          <>
            <input
              type="text"
              autoComplete="off"
              placeholder="Scrie sau spune răspunsul în engleză…"
              style={{ flex: '1 1 220px' }}
              value={v}
              onChange={(e) => setV(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && send()}
            />
            <MicButton value={v} onChange={setV} onUsed={() => (run.voice = true)} />
            <button className="go" disabled={wait} onClick={() => send()}>
              {retry ? 'Încearcă din nou' : 'Trimite'}
            </button>
            {retry && (
              <button
                className="ghost"
                disabled={wait}
                onClick={() => {
                  const [bot, , , model] = turns[cur]
                  mark(false, { q: `${N}: „${bot}”`, your: last.current.text, right: model, why: last.current.why || 'Răspunsul poate fi mai complet.' })
                  advance()
                }}
              >
                Treci mai departe
              </button>
            )}
          </>
        )}
      </div>
    </>
  )
}

/* ---------- recapitulare la intervale ---------- */
export function SrsStep({ step, mark, next }: StepProps) {
  const [en, ro] = step.w!
  const S = getS()
  const v = S.srs[en] || { b: 0, due: '' }
  const mc = v.b < 2
  const [fb, setFb] = useState<FB>(null)
  const [val, setVal] = useState('')
  const opts = useMemo(() => [ro, ...shuffle(Object.values(S.learned).filter((r) => r !== ro)).slice(0, 3)], [en]) // eslint-disable-line react-hooks/exhaustive-deps
  const upd = (ok: boolean) => {
    v.b = ok ? Math.min(IV.length - 1, v.b + 1) : 0
    const d = new Date()
    d.setDate(d.getDate() + (ok ? IV[v.b] : 1))
    v.due = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0')
    S.srs[en] = v
  }
  const later = (ok: boolean) => (ok ? `Revine peste ${IV[v.b]} ${IV[v.b] === 1 ? 'zi' : 'zile'}.` : '')
  useEffect(() => {
    if (mc) say(en)
  }, [en, mc])
  if (mc)
    return (
      <>
        <span className="tag">Recapitulare · ce înseamnă?</span>
        <FlipWord front={en} back={ro} flipped={!!fb} />
        <button className="say" onClick={() => say(en)}>
          ▶ Ascultă
        </button>
        <Options
          two
          options={opts}
          correct={ro}
          onDone={(ok, y) => {
            upd(ok)
            mark(ok, { q: `Ce înseamnă „${en}”?`, your: y, right: ro, why: '' })
            setFb({
              ok,
              body: (
                <>
                  <mark>{en}</mark> = {ro}
                </>
              ),
              why: ok ? later(true) : 'Îl repetăm mâine, ca să se fixeze.',
            })
          }}
        />
        {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
      </>
    )
  const check = () => {
    if (!val.trim() || fb) return
    const y = norm(val).replace(/^to /, ''),
      r = norm(en).replace(/^to /, ''),
      ok = y === r || (lev(y, r) === 1 && r.length > 4)
    say(en)
    upd(ok)
    mark(ok, { q: `Scrie: „${ro}”`, your: val, right: en, why: '' })
    setFb({
      ok,
      body: (
        <>
          {ro} = <mark>{en}</mark>
        </>
      ),
      why: ok ? later(true) : `Corect era „${en}”. Îl repetăm mâine.`,
    })
  }
  return (
    <>
      <span className="tag">Recapitulare · scrie în engleză</span>
      <div className="big">{ro}</div>
      <input
        type="text"
        autoFocus
        autoComplete="off"
        autoCapitalize="off"
        placeholder="Scrie cuvântul…"
        value={val}
        disabled={!!fb}
        onChange={(e) => setVal(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && check()}
      />
      <div className="row">
        <button className="go" disabled={!!fb} onClick={check}>
          Verifică
        </button>
      </div>
      {fb && <Feedback ok={fb.ok} why={fb.why} onNext={next}>{fb.body}</Feedback>}
    </>
  )
}

export const STEPS = { word: WordStep, write: WriteStep, tiles: TilesStep, trans: TransStep, gap: GapStep, rule: RuleStep, gram: GramStep, listen: ListenStep, conv: ConvStep, srs: SrsStep }
export { lessonById }
