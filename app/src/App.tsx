import type { ReactNode } from 'react'
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import { Shell } from './ui/Shell'
import { LifeGate } from './ui/Lives'
import { firstRoute } from './routes'
import { useApp } from './state/store'
import { Login } from './pages/Login'
import { Interests, LangPick, LevelPick, LevelTest, MinutesPick } from './pages/Onboarding'
import { Home } from './pages/Home'
import { LessonIntro, Lessons, NotFound } from './pages/Lessons'
import { LessonRoute, ReviewRoute, SrsRoute } from './lesson/Player'
import { Practice } from './pages/Practice'
import { Words } from './pages/Words'
import { NewPassword } from './pages/NewPassword'
import { Pron, RescueList, RescueQuiz, ScenList, ScenPlay, Speak60, SpeakHub, Talk } from './pages/Speak'
import { Articles, NewArticle, ReadArticle } from './pages/Articles'
import { Progress } from './pages/Progress'
import { League } from './pages/League'
import { Profile } from './pages/Profile'

/** Paginile aplicației cer cont (sau „fără cont”) și pașii de pornire făcuți. */
function Need({ children, setup }: { children: ReactNode; setup?: boolean }) {
  useApp()
  const loc = useLocation()
  const r = firstRoute()
  if (r === '/intra') return <Navigate to="/intra" replace />
  if (!setup && r !== '/' && r !== loc.pathname) return <Navigate to={r} replace />
  return <>{children}</>
}

export default function App() {
  return (
    <BrowserRouter>
      <Shell>
        <Routes>
          <Route path="/intra" element={<Login />} />
          <Route path="/parola-noua" element={<NewPassword />} />
          <Route path="/start/limba" element={<Need setup><LangPick /></Need>} />
          <Route path="/start/nivel" element={<Need setup><LevelPick /></Need>} />
          <Route path="/start/test" element={<Need setup><LevelTest /></Need>} />
          <Route path="/start/minute" element={<Need setup><MinutesPick /></Need>} />
          <Route path="/start/interese" element={<Need setup><Interests first /></Need>} />
          <Route path="/" element={<Need><Home /></Need>} />
          <Route path="/lectii" element={<Need><Lessons /></Need>} />
          <Route path="/lectii/:id" element={<Need><LessonIntro /></Need>} />
          <Route path="/lectie/:id" element={<Need><LifeGate><LessonRoute /></LifeGate></Need>} />
          <Route path="/exerseaza" element={<Need><Practice /></Need>} />
          <Route path="/exerseaza/cuvinte" element={<Need><Words /></Need>} />
          <Route path="/exerseaza/recapitulare" element={<Need><SrsRoute /></Need>} />
          <Route path="/exerseaza/greseli" element={<Need><ReviewRoute /></Need>} />
          <Route path="/vorbeste" element={<Need><SpeakHub /></Need>} />
          <Route path="/vorbeste/60" element={<Need><Speak60 /></Need>} />
          <Route path="/vorbeste/conversatie" element={<Need><Talk /></Need>} />
          <Route path="/vorbeste/fraze" element={<Need><RescueList /></Need>} />
          <Route path="/vorbeste/fraze/exersare" element={<Need><LifeGate><RescueQuiz /></LifeGate></Need>} />
          <Route path="/vorbeste/pronuntie" element={<Need><Pron /></Need>} />
          <Route path="/vorbeste/scenarii" element={<Need><ScenList /></Need>} />
          <Route path="/vorbeste/scenarii/:id" element={<Need><LifeGate><ScenPlay /></LifeGate></Need>} />
          <Route path="/articole" element={<Need><Articles /></Need>} />
          <Route path="/articole/nou" element={<Need><LifeGate><NewArticle /></LifeGate></Need>} />
          <Route path="/articole/citeste" element={<Need><LifeGate><ReadArticle /></LifeGate></Need>} />
          <Route path="/evolutie" element={<Need><Progress /></Need>} />
          <Route path="/clasament" element={<Need><League /></Need>} />
          <Route path="/profil" element={<Need><Profile /></Need>} />
          <Route path="/profil/interese" element={<Need><Interests /></Need>} />
          <Route path="/profil/test" element={<Need><LevelTest after="/profil" /></Need>} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Shell>
    </BrowserRouter>
  )
}
