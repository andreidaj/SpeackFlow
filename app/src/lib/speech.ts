import { useCallback, useEffect, useRef, useState } from 'react'

let sayTimer: ReturnType<typeof setTimeout> | undefined

/** Citește cu voce un text în engleză.
 *  Pornim vorbirea cu o mică pauză: în Chrome, `cancel()` urmat imediat de `speak()` pierde uneori
 *  textul (mai ales când pagina abia s-a schimbat sau React rulează efectul de două ori în modul dev).
 *  Dacă vin mai multe cereri una după alta, se citește doar ultima. */
export function say(t: string, rate = 1) {
  try {
    const ss = window.speechSynthesis
    if (!ss) return
    if (ss.speaking || ss.pending) ss.cancel()
    clearTimeout(sayTimer)
    sayTimer = setTimeout(() => {
      const u = new SpeechSynthesisUtterance(t)
      u.lang = 'en-US'
      u.rate = rate
      const vs = ss.getVoices()
      const v = vs.find((x) => /^en[-_]us/i.test(x.lang)) ?? vs.find((x) => /^en/i.test(x.lang))
      if (v) u.voice = v
      ss.resume()
      ss.speak(u)
    }, 120)
  } catch {
    /* fără voce în acest browser */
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

/**
 * Microfonul. `start(onText)` trimite tot textul recunoscut până acum (final + parțial).
 * `onEnd` e apelat când microfonul se oprește.
 */
export function useDictation() {
  const [on, setOn] = useState(false)
  const rec = useRef<SR>(null)
  const [denied, setDenied] = useState(false)

  const stop = useCallback(() => {
    try {
      rec.current?.stop()
    } catch {
      /* deja oprit */
    }
  }, [])

  const start = useCallback(
    (onText: (text: string) => void, onEnd?: (finalText: string) => void) => {
      if (!SRClass) return
      stop()
      const r = new SRClass()
      r.lang = 'en-US'
      r.continuous = true
      r.interimResults = true
      let finalText = ''
      r.onresult = (e: SR) => {
        let interim = ''
        finalText = ''
        for (let i = 0; i < e.results.length; i++) {
          const t = e.results[i][0].transcript
          if (e.results[i].isFinal) finalText += t + ' '
          else interim += t
        }
        onText((finalText + interim).trim())
      }
      r.onerror = (e: SR) => {
        if (e.error === 'not-allowed' || e.error === 'service-not-allowed') setDenied(true)
      }
      r.onend = () => {
        setOn(false)
        rec.current = null
        onEnd?.(finalText.trim())
      }
      rec.current = r
      try {
        r.start()
        setOn(true)
      } catch {
        setOn(false)
      }
    },
    [stop],
  )

  useEffect(() => () => stop(), [stop])
  return { on, start, stop, supported: micSupported && !denied }
}
