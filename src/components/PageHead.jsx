import Mark from './Mark.jsx'
import { img } from '../data/site.js'

export default function PageHead({ title, text, image }) {
  return (
    <section className="pagehead">
      <img src={img(image)} alt="" decoding="async" />
      <Mark className="watermark" />
      <div className="wrap">
        <h1>{title}</h1>
        <p>{text}</p>
      </div>
    </section>
  )
}
