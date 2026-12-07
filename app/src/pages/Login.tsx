import { useNavigate } from 'react-router-dom'
import { Cube, usePaint } from '../ui/common'
import { firstRoute } from '../routes'
import { enterLocal } from '../account'

export function Login() {
  usePaint('#7b4dff')
  const nav = useNavigate()
  return (
    <>
      <section className="hero glass login">
        <div className="hcopy">
          <span className="tag">SpeakFlow · engleză</span>
          <h1 className="mega">
            Vorbește engleza <span className="grad">fără să te blochezi.</span>
          </h1>
          <p className="lead">10 minute pe zi. Cuvinte, gramatică, vorbit la microfon, scenarii din viața reală și articole despre IT, toate pe nivelul tău.</p>
          <div id="auth" className="auth glass2">
            <h3>Intră în aplicație</h3>
            <p className="sub">Fără cont, progresul se salvează doar pe acest dispozitiv.</p>
            <button
              className="go wide"
              onClick={() => {
                enterLocal()
                nav(firstRoute())
              }}
            >
              Continuă fără cont
            </button>
          </div>
        </div>
        <Cube />
      </section>
      <div className="tiles3">
        <div className="tile tilt" style={{ '--c': '#2f6bff' } as React.CSSProperties}>
          <b>48 de lecții</b>
          <span>pe 4 niveluri, cu stele de câștigat</span>
        </div>
        <div className="tile tilt" style={{ '--c': '#e0338a' } as React.CSSProperties}>
          <b>Vorbește liber</b>
          <span>microfon, pronunție și scenarii reale</span>
        </div>
        <div className="tile tilt" style={{ '--c': '#13b26b' } as React.CSSProperties}>
          <b>XP și clasament</b>
          <span>insigne și ligă săptămânală</span>
        </div>
      </div>
    </>
  )
}
