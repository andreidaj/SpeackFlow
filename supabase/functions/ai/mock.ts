// Răspunsuri de test, folosite când AI_MOCK=1 (pe calculator, fără cheie API și fără costuri).
// Arată la fel ca răspunsurile adevărate, ca să poți încerca toate ecranele aplicației.

// deno-lint-ignore no-explicit-any
export function mock(action: string, b: any) {
  const fix = { wrong: 'I am agree', right: 'I agree', why: '(test) „agree” e verb, deci nu are nevoie de „am”.' }
  switch (action) {
    case 'eval':
    {
      // în modul de test nota depinde doar de lungime, ca să poți vedea toate notele: 1-3 cuvinte = Rău, 4-6 = Bine, 7-11 = Foarte bine, 12+ = Excelent
      const n = String(b?.answer ?? '').trim().split(/\s+/).filter(Boolean).length
      const score = n < 4 ? 3 : n < 7 ? 6 : n < 12 ? 8 : 9
      return { score, good: '(test) Nota e simulată după lungimea răspunsului. Corecturile adevărate apar doar cu Claude conectat.', fixes: [], tip: '(test) Aici apare o sugestie: cum ar suna și mai natural.', better: '(test) I went to the pool in Timișoara. It is really amazing!' }
    }
    case 'speech':
      return {
        score: 6,
        summary: '(test) Ai vorbit fără pauze lungi. Încearcă să legi ideile cu „because”.',
        fixes: [fix],
        links: ['because', 'however'],
        phrases: [['In my opinion', 'În opinia mea'], ['The thing is', 'Chestia e că'], ['For example', 'De exemplu']],
        better: 'In my opinion, this is important because it changes how we live.',
      }
    case 'scenario': {
      const n = Array.isArray(b?.history) ? b.history.length : 0
      return { reply: n ? `(test) Thank you! Can you tell me more? (turn ${Math.ceil(n / 2) + 1})` : '(test) Hello! Welcome. How can I help you today?', fixes: n ? [fix] : [], tip: n ? '(test) Folosește propoziții scurte.' : '' }
    }
    case 'talk': {
      const n = Array.isArray(b?.history) ? b.history.length : 0
      return { reply: n ? `(test) Oh, that's interesting! Why do you think so? (turn ${Math.ceil(n / 2) + 1})` : `(test) Hi! Let's talk. ${String(b?.topic ?? '')}`, fixes: n ? [fix] : [], tip: '' }
    }
    case 'talk-score':
      return {
        score: 7,
        summary: '(test) Ai ținut conversația. Încearcă răspunsuri mai lungi.',
        fixes: [fix],
        links: ['because', 'however'],
        phrases: [['In my opinion', 'În opinia mea'], ['The thing is', 'Chestia e că'], ['For example', 'De exemplu']],
        better: 'I think living in a city is better because there are more jobs.',
      }
    case 'lesson':
      return {
        id: b?.id,
        lv: b?.lv ?? 'A1',
        title: b?.title ?? 'Lecție de test',
        gen: true,
        words: [['ball', 'minge'], ['team', 'echipă'], ['goal', 'gol'], ['match', 'meci'], ['coach', 'antrenor'], ['win', 'a câștiga']],
        sent: [['Echipa mea câștigă.', 'My team wins'], ['Îmi place fotbalul.', 'I like football'], ['Antrenorul e bun.', 'The coach is good']],
        gram: { name: '(test) Prezentul simplu', rule: '(test) Folosim <b>I play</b> pentru obiceiuri.', q: [['I ___ football.', 'play', ['play', 'plays', 'playing'], '(test)', 'Eu joc fotbal.'], ['She ___ tennis.', 'plays', ['plays', 'play', 'playing'], '(test)', 'Ea joacă tenis.'], ['We ___ every day.', 'train', ['train', 'trains', 'training'], '(test)', 'Ne antrenăm zilnic.']] },
        listen: [['Do you like sport?', 'Yes, I love football.', ['It is blue.'], '(test)'], ['Who is your coach?', 'Mr. Pop.', ['On Monday.'], '(test)'], ['When do you train?', 'Every evening.', ['My brother.'], '(test)']],
        conv: [['(test) Hi! Do you play any sport?', 'Spune ce sport faci: I play…', ['play', 'football'], 'I play football.'], ['(test) Cool! Who is your favourite player?', 'My favourite player is…', ['favourite', 'player'], 'My favourite player is Hagi.']],
      }
    case 'scenario-score':
      return { score: 8, summary: '(test) Ai dus conversația până la capăt.', done: [true, true, false, true], improve: ['(test) Pune mai multe întrebări.'] }
    case 'article':
      return {
        id: 'art-' + Date.now(),
        lv: b?.lv ?? 'A2',
        topic: b?.topic ?? 'Programare',
        title: '(test) What Is an App?',
        intro: '(test) Un text scurt despre aplicații.',
        p: ['An app is a small program. You use apps on your phone every day.', 'Developers write apps with code. They test the app before people use it.'],
        gl: [['program', 'program'], ['developer', 'programator'], ['code', 'cod'], ['test', 'a testa']],
        qs: [
          ['What is an app?', 'A small program', ['A phone', 'A game console'], '(test) Paragraful 1.'],
          ['Who writes apps?', 'Developers', ['Teachers', 'Doctors'], '(test) Paragraful 2.'],
          ['What do developers do before people use the app?', 'They test it', ['They sell the phone', 'They delete it'], '(test) Paragraful 2.'],
        ],
        open: 'Which app do you use the most and why?',
      }
  }
  return null
}
