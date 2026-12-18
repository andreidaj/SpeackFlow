import type { Content, GramMore, Lesson, Level } from './types'
import catalog from '../../../continut/catalog-lectii.json'
import written from '../../../continut/lectii-scrise.json'
import why from '../../../continut/explicatii.json'
import test from '../../../continut/test-nivel.json'
import levels from '../../../continut/niveluri.json'
import challenges from '../../../continut/provocari-zilnice.json'
import rescue from '../../../continut/fraze-de-salvare.json'
import speakTopics from '../../../continut/subiecte-vorbit.json'
import pron from '../../../continut/propozitii-pronuntie.json'
import scenarios from '../../../continut/scenarii.json'
import badges from '../../../continut/insigne.json'
import interests from '../../../continut/interese.json'
import article from '../../../continut/articol-exersare.json'
import gramMore from '../../../continut/gramatica-detalii.json'

/**
 * Fișierele din folderul `continut/`, cu numele fără „.json”.
 * Aceleași chei sunt folosite și în tabelul `content` din baza de date.
 */
export type RawContent = Record<string, unknown>

export const BUNDLED: RawContent = {
  'catalog-lectii': catalog,
  'lectii-scrise': written,
  explicatii: why,
  'test-nivel': test,
  niveluri: levels,
  'provocari-zilnice': challenges,
  'fraze-de-salvare': rescue,
  'subiecte-vorbit': speakTopics,
  'propozitii-pronuntie': pron,
  scenarii: scenarios,
  insigne: badges,
  interese: interests,
  'articol-exersare': article,
  'gramatica-detalii': gramMore,
}

/* eslint-disable @typescript-eslint/no-explicit-any */
export function fromRaw(raw: RawContent, extraLessons: Lesson[] = []): Content {
  const r = (k: string): any => raw[k] ?? BUNDLED[k]
  const lessons: Record<string, Lesson> = {}
  for (const l of r('lectii-scrise') as Lesson[]) lessons[l.id] = l
  for (const l of extraLessons) lessons[l.id] = l
  const lv = r('niveluri')
  return {
    topics: (r('catalog-lectii') as any[]).map((t) => ({ id: t.id, lv: t.nivel as Level, title: t.titlu, grammar: t.gramatica })),
    lessons,
    why: r('explicatii'),
    test: r('test-nivel'),
    levels: lv.niveluri,
    diff: lv.dificultate,
    challenges: (r('provocari-zilnice') as any[]).map((c) => ({ kind: c.tip, question: c.intrebare, answer: c.raspuns, options: c.variante, why: c.explicatie })),
    rescue: (r('fraze-de-salvare') as any[]).map((x) => ({ cat: x.categorie, en: x.engleza, ro: x.romana, when: x.cand })),
    speakTopics: r('subiecte-vorbit'),
    pron: r('propozitii-pronuntie'),
    scenarios: (r('scenarii') as any[]).map((s) => ({ id: s.id, title: s.titlu, desc: s.descriere, role: s.rol, goals: s.obiective })),
    badges: (r('insigne') as any[]).map((b) => ({ id: b.id, name: b.nume, desc: b.descriere })),
    interests: r('interese'),
    fallbackArticle: r('articol-exersare'),
    gramMore: gramMoreOf(r('gramatica-detalii') ?? {}),
  }
}

function gramMoreOf(raw: Record<string, any>): Record<string, GramMore> {
  const one = (x: any): GramMore | null =>
    x && Array.isArray(x.randuri) ? { title: x.titlu, intro: x.intro, cols: x.coloane ?? [], rows: x.randuri, speak: x.citeste ?? [0], note: x.nota } : null
  const out: Record<string, GramMore> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (k.startsWith('_')) continue
    const g = one(v?.['la fel ca'] ? raw[v['la fel ca']] : v)
    if (g) out[k] = g
  }
  return out
}

let C: Content = fromRaw(BUNDLED)

/** Conținutul încărcat la pornire (din baza de date sau, dacă nu e configurată, din aplicație). */
export const content = (): Content => C
export function setContent(c: Content) {
  C = c
}

export const topic = (id: string) => C.topics.find((t) => t.id === id)
/** De unde vin lecțiile create pentru contul curent (le setează starea aplicației). */
let own: (id: string) => Lesson | null = () => null
export const setOwnLessons = (f: (id: string) => Lesson | null) => (own = f)
export const lessonById = (id: string): Lesson | null => C.lessons[id] ?? own(id)
export const diffOf = (lv: Level | null) => C.diff[lv || 'A1']

/** „Vezi mai mult” pentru gramatica unei lecții (după subiectul din catalog), dacă există. */
export const gramMoreFor = (lessonId: string): GramMore | null => {
  const g = topic(lessonId)?.grammar
  return (g && C.gramMore[g]) || null
}
