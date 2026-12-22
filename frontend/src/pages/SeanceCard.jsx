import { Card, Collapse, Tag } from 'antd';

export const modes = { presentiel: 'Présentiel', distance: 'À distance', les_deux: 'Présentiel ou à distance' };

// Carte réutilisée par le catalogue et l'espace apprenant
export default function SeanceCard({ s, children }) {
  return (
    <Card title={s.titre} extra={<Tag color="blue">{s.domaine}</Tag>}>
      <p>Formateur : {s.formateur}</p>
      <p>{s.date} · {s.debut} – {s.fin} ({s.duree} min)</p>
      <p>{modes[s.mode]} · <b>{Number(s.tarif)} DH</b> · {s.restantes} place(s) restante(s)</p>
      <Collapse ghost items={[{
        key: 'p', label: 'Programme détaillé',
        children: s.programme.map((e, i) => <div key={i}>{e.chapitre} — {e.titre} ({e.duree_minutes} min)</div>),
      }]} />
      {children}
    </Card>
  );
}
