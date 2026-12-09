import { useCallback, useEffect, useRef, useState } from 'react'
import { t } from './i18n'
import { langOf } from './langs'
import { getS } from '../state/store'

/** Vocea limbii pe care o înveți (citire și recunoaștere). */
const voiceLang = () => langOf(getS().langs?.learn)?.voice ?? 'en-US'

let sayTimer: ReturnType<typeof setTimeout> | undefined

/** Citește cu voce un text în engleză.
 *  Pornim vorbirea cu o mică pauză: în Chrome, `cancel()` urmat imediat de `speak()` pierde uneori
 *  textul (mai ales când pagina abia s-a schimbat sau React rulează efectul de două ori în modul dev).
 *  Dacă vin mai multe cereri una după alta, se citește doar ultima. */
export function say(t: string, rate = 1, onEnd?: () => void) {
  let ended = false
  const done = () => {
    if (ended) return
    ended = true
    clearTimeout(guard)
    onEnd?.()
  }
  // Chrome uneori nu trimite „onend”: după durata estimată a textului continuăm oricum.
  const guard = onEnd ? setTimeout(done, 2500 + t.split(/\s+/).length * (420 / rate)) : undefined
  try {
    const ss = window.speechSynthesis
    if (!ss) return done()
    if (ss.speaking || ss.pending) ss.cancel()
    clearTimeout(sayTimer)
    sayTimer = setTimeout(() => {
      const u = new SpeechSynthesisUtterance(t)
      const vl = voiceLang()
      u.lang = vl
      u.rate = rate
      const vs = ss.getVoices(),
        norm = (l: string) => l.replace('_', '-').toLowerCase()
      const v = vs.find((x) => norm(x.lang) === vl.toLowerCase()) ?? vs.find((x) => norm(x.lang).startsWith(vl.slice(0, 2).toLowerCase()))
      if (v) u.voice = v
      u.onend = done
      u.onerror = done
      ss.resume()
      ss.speak(u)
    }, 120)
  } catch {
    /* fără voce în acest browser */
    done()
  }
}
export function hush() {
  clearTimeout(sayTimer)
  try {
    speechSynthesis.cancel()
  } catch {
    /* nimic */
  }
}

/* Web Speech API: recunoașterea vocii, în Chrome, Edge și Safari. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type SR = any
const SRClass: SR = typeof window !== 'undefined' ? (window as SR).SpeechRecognition || (window as SR).webkitSpeechRecognition : null
export const micSupported = !!SRClass
const secure = typeof window === 'undefined' || window.isSecureContext

/** Mesajul în română pentru fiecare motiv pentru care microfonul nu merge. */
export const MIC_MSG = {
  get unsupported() {
    return t('Browserul acesta nu recunoaște vocea (de exemplu Firefox). Folosește Chrome, Edge sau Safari, sau scrie răspunsul.')
  },
  get insecure() {
    return t('Microfonul merge doar pe o adresă sigură (https sau localhost). Acum ești pe {0}. Pe calculator deschide http://localhost:5173, iar pe telefon pornește aplicația cu „npm run dev:telefon”.', [typeof location !== 'undefined' ? location.host : t('altă adresă')])
  },
  get denied() {
    return t('Browserul nu are voie să folosească microfonul. Apasă pe lacătul de lângă adresă, permite „Microfon” și reîncarcă pagina.')
  },
  get service() {
    return t('Browserul acesta are microfonul blocat pentru recunoașterea vocii (se întâmplă în Brave, Opera sau Vivaldi). Folosește Chrome, Edge sau Safari, sau scrie răspunsul.')
  },
  get network() {
    return t('Recunoașterea vocii are nevoie de internet (Chrome trimite sunetul la Google ca să-l transforme în text). Verifică internetul și mai încearcă.')
  },
  get capture() {
    return t('Nu găsesc niciun microfon. Verifică dacă e conectat și ales în setările de sunet.')
  },
  get silence() {
    return t('Nu am auzit nimic. Vorbește mai aproape de microfon și mai încearcă.')
  },
}

/**
 * Microfonul. `start(onText)` trimite tot textul recunoscut până acum (final + parțial).
 * `onEnd` e apelat când microfonul se oprește. `error` e un mesaj în română când ceva nu merge.
 */
export function useDictation() {
  const [on, setOn] = useState(false)
  const rec = useRef<SR>(null)
  const [error, setError] = useState('')
  const [blocked, setBlocked] = useState(false)

  const stop = useCallback(() => {
    try {
      rec.current?.stop()
    } catch {
      /* deja oprit */
    }
  }, [])

  const start = useCallback(
    (onText: (text: string) => void, onEnd?: (finalText: string) => void) => {
      if (!SRClass) return setError(MIC_MSG.unsupported)
      if (!secure) return setError(MIC_MSG.insecure)
      stop()
      setError('')
      const r = new SRClass()
      r.lang = voiceLang()
      r.continuous = true
      r.interimResults = true
      let finalText = '',
        any = false,
        failed = false
      r.onresult = (e: SR) => {
        let interim = ''
        finalText = ''
        any = true
        for (let i = 0; i < e.results.length; i++) {
          const t = e.results[i][0].transcript
          if (e.results[i].isFinal) finalText += t + ' '
          else interim += t
        }
        onText((finalText + interim).trim())
      }
      r.onerror = (e: SR) => {
        failed = true
        const m: Record<string, string> = {
          'not-allowed': MIC_MSG.denied,
          'service-not-allowed': MIC_MSG.service,
          network: MIC_MSG.network,
          'audio-capture': MIC_MSG.capture,
          'no-speech': MIC_MSG.silence,
        }
        if (e.error === 'aborted') return
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setBlocked(true)
        setError(m[e.error] ?? t('Microfonul nu a mers ({0}). Mai încearcă sau scrie răspunsul.', [e.error]))
      }
      r.onend = () => {
        setOn(false)
        rec.current = null
        if (!any && !failed) setError(MIC_MSG.silence)
        onEnd?.(finalText.trim())
      }
      rec.current = r
      try {
        r.start()
        setOn(true)
      } catch {
        setOn(false)
        setError(t('Microfonul nu a putut porni. Reîncarcă pagina și mai încearcă.'))
      }
    },
    [stop],
  )

  useEffect(() => () => stop(), [stop])
  /** `supported`: are rost să arătăm butonul (browserul știe, iar adresa e sigură și n-a fost refuzat). */
  return { on, start, stop, error, supported: micSupported && secure && !blocked, why: !micSupported ? MIC_MSG.unsupported : !secure ? MIC_MSG.insecure : blocked ? error : '' }
}
