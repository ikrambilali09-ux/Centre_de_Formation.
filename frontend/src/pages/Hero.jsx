// En-tête animé du catalogue, alimenté par les vraies séances
export default function Hero({ seances }) {
  return (
    <section className="hero">
      <div>
        <h1>Le savoir qui fait avancer votre carrière</h1>
        <div className="trait" />
        <p>Des formateurs validés, des programmes vérifiés, au centre ou à distance.</p>
      </div>
      <div className="pile">
        {seances.slice(0, 3).map((s) => (
          <article key={s.id} className="carte">
            <b style={{ color: '#A8326B' }}>{s.domaine}</b>
            <h2>{s.titre}</h2>
            <span>{s.date} · {Number(s.tarif)} DH</span>
            <div className="jauge"><i style={{ width: `${(100 * (s.places - s.restantes)) / s.places}%` }} /></div>
            <small>{s.restantes} place(s) restante(s)</small>
          </article>
        ))}
      </div>
    </section>
  );
}
