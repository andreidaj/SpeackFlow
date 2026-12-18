import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { lessonById } from "../content";
import { useApp } from "../state/store";
import { openMistakes, srsDue, wordCards } from "../state/logic";
import { Ring, usePaint } from "../ui/common";
import { say } from "../lib/speech";
import { t } from '../lib/i18n'

export function Practice() {
  usePaint("var(--p5)");
  const nav = useNavigate();
  const { S } = useApp();
  const [mix, setMix] = useState(0);
  const [flip, setFlip] = useState<Record<string, boolean>>({});
  const om = openMistakes(),
    rep = om.filter((m) => m.t !== "conv" && m.lid && lessonById(m.lid)).length,
    due = srsDue(),
    tot2 = Object.keys(S.srs).length,
    strong = Object.values(S.srs).filter((v) => v.b >= 3).length;
  const [cards, setCards] = useState(() => wordCards());
  return (
    <>
      <header className="phead">
        <h1 className="mega sm">{t('Exersează')}</h1>
        <p className="lead">{t('Repetarea la intervale îți aduce fiecare cuvânt înapoi exact înainte să-l uiți: după 1, 3, 7, 14, 30 și 60 de zile.')}</p>
      </header>
      <div className="pgrid">
        <div
          className="glass practice tilt"
          style={{ "--sc": "var(--p2)" } as React.CSSProperties}
        >
          <Ring
            p={tot2 ? (strong / tot2) * 100 : 0}
            c="var(--p2)"
            big={due.length}
            small={t('de azi')}
          />
          <div>
            <b>
              {due.length ? t('Recapitularea zilei') : t('Nimic de recapitulat azi')}
            </b>
            <span>
              {tot2
                ? t('{0} din {1} cuvinte sunt deja bine fixate.', [strong, tot2])
                : t('Cuvintele învățate apar aici automat.')}
            </span>
            {due.length > 0 && (
              <div className="row">
                <button
                  className="go"
                  style={{ "--sc": "var(--p2)" } as React.CSSProperties}
                  onClick={() => nav("/exerseaza/recapitulare")}
                >{t('Începe · {0} cuvinte', [Math.min(15, due.length)])}</button>
              </div>
            )}
          </div>
        </div>
        <div className="glass practice tilt">
          <Ring
            p={rep ? Math.min(100, rep * 10) : 100}
            c="var(--p5)"
            big={rep}
            small={t('greșeli')}
          />
          <div>
            <b>{rep ? t('Repetă greșelile') : t('Nicio greșeală de repetat')}</b>
            <span>
              {rep
                ? t('Primești înapoi exercițiile la care ai greșit.')
                : t('Ce greșești în lecții apare aici.')}
            </span>
            {rep > 0 && (
              <div className="row">
                <button
                  className="go"
                  onClick={() => nav("/exerseaza/greseli")}
                >{t('Începe repetarea')}</button>
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="phead2">
        <div>
          <h2>{t('Cartonașele tale')}</h2>
          {cards.length > 0 && <p className="note">{t('Întâi cuvintele greșite la lecții, apoi cele mai puțin fixate. Când răspunzi corect la un cuvânt greșit, iese dintre primele.')}</p>}
        </div>
        {cards.length > 0 && (
          <div className="row" style={{ margin: 0 }}>
            <button
              className="glassbtn"
              onClick={() => nav("/exerseaza/cuvinte")}
            >{t('Toate cuvintele ({0})', [Object.keys(S.learned).length])}</button>
            <button
              className="glassbtn"
              onClick={() => {
                setCards(wordCards());
                setFlip({});
                setMix(mix + 1);
              }}
            >{t('Amestecă')}</button>
          </div>
        )}
      </div>
      {cards.length ? (
        <div className="fgrid" key={mix}>
          {cards.map(({ w: [e, r], miss }) => (
            <button
              key={e}
              className={`fcard${miss ? " hard" : ""}${flip[e] ? " flip" : ""}`}
              onClick={() => {
                if (!flip[e]) say(e);
                setFlip({ ...flip, [e]: !flip[e] });
              }}
            >
              <span className="in">
                {flip[e] ? (
                  <span className="bk" key="b">
                    {r}
                    <small>{t('▶ ascultă')}</small>
                  </span>
                ) : (
                  <span className="fr" key="f">
                    {e}
                    <small>
                      {miss > 1 ? t('îți scapă des') : miss ? t('greșit la lecție') : t('apasă ca să întorci')}
                    </small>
                  </span>
                )}
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className="glass empty">
          <b>{t('Încă nu ai cuvinte învățate.')}</b>
          <span>{t('Fă o lecție sau citește un articol, iar cuvintele noi apar aici.')}</span>
        </div>
      )}
    </>
  );
}
