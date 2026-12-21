import { useEffect, useState } from 'react';
import { Avatar, Button, Card, Form, Input, Select, message } from 'antd';
import api from '../services/api';
import { statuts } from './Formateurs';

export default function Profil() {
  const [form] = Form.useForm();
  const [moi, setMoi] = useState(null);
  const [domaines, setDomaines] = useState([]);
  const [photo, setPhoto] = useState(null);

  const charger = async () => {
    const [p, d] = await Promise.all([api.get('/formateurs/moi'), api.get('/domaines')]);
    setDomaines(d.data);
    setMoi(p.data);
  };
  useEffect(() => { charger(); }, []);

  const envoyer = async (v) => {
    const data = new FormData();
    data.append('qualifications', v.qualifications || '');
    data.append('experiences', v.experiences || '');
    data.append('domaines', JSON.stringify(v.domaines || []));
    if (photo) data.append('photo', photo);
    try {
      await api.put('/formateurs/moi', data);
      message.success('Profil enregistré');
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };

  if (!moi) return null;
  const options = domaines.filter((d) => !d.parent_id).map((p) => ({
    label: p.nom,
    options: [p, ...domaines.filter((d) => d.parent_id === p.id)].map((d) => ({ value: d.id, label: d.nom })),
  }));

  return (
    <Card title="Mon profil" extra={statuts[moi.statut]} style={{ maxWidth: 600, margin: 'auto' }}>
      <Avatar size={80} src={moi.photo && `http://localhost:5000/uploads/${moi.photo}`}>{moi.prenom[0]}</Avatar>
      <Form form={form} layout="vertical" onFinish={envoyer} initialValues={{
        qualifications: moi.qualifications,
        experiences: moi.experiences,
        domaines: moi.domaine_ids ? moi.domaine_ids.split(',').map(Number) : [],
      }}>
        <Form.Item label="Photo (JPG ou PNG, 2 Mo maximum)">
          <input type="file" accept="image/jpeg,image/png" onChange={(e) => setPhoto(e.target.files[0])} />
        </Form.Item>
        <Form.Item name="domaines" label="Domaines et spécialités">
          <Select mode="multiple" options={options} />
        </Form.Item>
        <Form.Item name="qualifications" label="Qualifications"><Input.TextArea /></Form.Item>
        <Form.Item name="experiences" label="Expériences"><Input.TextArea /></Form.Item>
        <Button type="primary" htmlType="submit">Enregistrer</Button>
      </Form>
    </Card>
  );
}
