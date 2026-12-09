import { FunctionsHttpError } from '@supabase/supabase-js'
import { supabase } from '../lib/supabase'
import { getAccount, getS } from '../state/store'
import { setAI, type AIClient } from '.'

/** Cererile către Claude trec prin funcția „ai” din Supabase (cheia API e doar pe server). */
async function call<T>(action: string, body: object): Promise<T> {
  if (!supabase) throw { code: 'no_claude' }
  if (getAccount().mode !== 'cloud') throw { code: 'auth' }
  const { data, error } = await supabase.functions.invoke('ai', { body: { action, ...body } })
  if (error) {
    let code = 'error'
    if (error instanceof FunctionsHttpError) {
      try {
        code = (await error.context.json()).code || code
      } catch {
        /* răspuns fără JSON */
      }
    }
    throw { code }
  }
  return data as T
}

export function installSupabaseAI() {
  if (!supabase) return
  const client: AIClient = {
    // Claude e disponibil doar cu cont: așa se poate aplica limita zilnică pe utilizator.
    available: () => getAccount().mode === 'cloud',
    evalAnswer: (lv, question, answer, extra) => call('eval', { lv, question, answer, extra }),
    analyzeSpeech: (lv, topic, text, secs) => call('speech', { lv, topic, text, secs }),
    scenarioTurn: (id, lv, history) => call('scenario', { id, lv, history }),
    scenarioScore: (id, lv, history) => call('scenario-score', { id, lv, history }),
    talkTurn: (lv, topic, history) => call('talk', { lv, topic, history, name: getS().aiName }),
    talkScore: (lv, topic, history) => call('talk-score', { lv, topic, history, name: getS().aiName }),
    newArticle: (lv, topic) => call('article', { lv, topic }),
    quota: () => call('quota', {}),
    newLesson: (req) => call('lesson', req),
  }
  setAI(client)
}
