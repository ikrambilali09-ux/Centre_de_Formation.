import { Card, Collapse, Tag } from 'antd';

export const modes = { presentiel: 'Présentiel', distance: 'À distance', les_deux: 'Présentiel ou à distance' };

// Carte réutilisée par le catalogue et l'espace apprenant
export default function SeanceCard({ s, children }) {
  return (
    <Card className="seance-card" title={s.titre} extra={<Tag>{s.domaine}</Tag>}>
      <p className="seance-trainer">Formateur : {s.formateur}</p>
      <div className="seance-meta">
        <span>{s.date}</span>
        <span>{s.debut} à {s.fin}</span>
        <span>{s.duree} min</span>
      </div>
      <p className="seance-info">
        <span>{modes[s.mode]}</span>
        <b>{Number(s.tarif)} DH</b>
        <span>{s.restantes} place(s) restante(s)</span>
      </p>
      <Collapse ghost items={[{
        key: 'p', label: 'Programme détaillé',
        children: s.programme.map((e, i) => <div key={i}>{e.chapitre} — {e.titre} ({e.duree_minutes} min)</div>),
      }]} />
      {children}
    </Card>
  );
}
