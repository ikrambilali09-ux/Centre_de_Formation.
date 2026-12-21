import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Alert, Button, Card, Input, Radio, Rate, Space, message } from 'antd';
import api from '../services/api';

export default function Activite() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [reponses, setReponses] = useState({});
  const [note, setNote] = useState(0);
  const [commentaire, setCommentaire] = useState('');

  const charger = () => api.get(`/activites/${id}`).then((r) => setD(r.data));
  useEffect(() => { charger(); }, [id]);

  const envoyer = async (url, data) => {
    try {
      await api.post(`/activites/${id}/${url}`, data);
      message.success('Enregistré');
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };

  if (!d) return null;
  const total = d.questions.reduce((s, q) => s + q.points, 0);
  return (
    <Space direction="vertical" style={{ width: '100%' }}>
      <Card title="QCM">
        {d.resultat ? <Alert type="success" message={`Votre score : ${d.resultat.score} / ${total}`} />
          : !d.commencee ? 'Disponible au début de la séance.'
          : !d.questions.length ? 'Aucun QCM pour le moment.' : (
            <>
              {d.questions.map((q) => (
                <div key={q.id} style={{ marginBottom: 16 }}>
                  <p><b>{q.enonce}</b> ({q.points} pt)</p>
                  <Radio.Group onChange={(e) => setReponses({ ...reponses, [q.id]: e.target.value })}
                    options={q.propositions.map((p) => ({ value: p.id, label: p.texte }))} />
                </div>
              ))}
              <Button type="primary" disabled={Object.keys(reponses).length < d.questions.length}
                onClick={() => envoyer('qcm', { reponses })}>Valider mes réponses</Button>
            </>
          )}
      </Card>
      <Card title="Comment évaluez-vous cette séance ?">
        {d.evaluation ? <Rate disabled value={d.evaluation.note} />
          : !d.terminee ? 'Disponible après la fin de la séance.' : (
            <Space direction="vertical" style={{ width: '100%' }}>
              <Rate value={note} onChange={setNote} />
              <Input.TextArea placeholder="Commentaire (facultatif)" onChange={(e) => setCommentaire(e.target.value)} />
              <Button type="primary" disabled={!note} onClick={() => envoyer('evaluation', { note, commentaire })}>Envoyer</Button>
            </Space>
          )}
      </Card>
    </Space>
  );
}
