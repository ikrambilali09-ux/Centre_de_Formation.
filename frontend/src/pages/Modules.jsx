import { useEffect, useState } from 'react';
import { Alert, Button, Card, Collapse, Form, Input, InputNumber, Popconfirm, Select, Space, Typography, message } from 'antd';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { statuts } from './Formateurs';

const duree = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h ${min % 60} min`);
const total = (elements) => elements.reduce((s, e) => s + e.duree_minutes, 0);
const requis = [{ required: true, message: 'Obligatoire' }];

// Petit formulaire d'ajout réutilisé pour les chapitres et les éléments
function Ajout({ placeholder, avecDuree, onAjout }) {
  const [form] = Form.useForm();
  return (
    <Form form={form} layout="inline" style={{ gap: 8, marginTop: 8 }}
      onFinish={async (v) => { if (await onAjout(v)) form.resetFields(); }}>
      <Form.Item name="titre" rules={requis}><Input placeholder={placeholder} /></Form.Item>
      {avecDuree && <Form.Item name="duree_minutes" rules={requis}><InputNumber min={1} precision={0} placeholder="Minutes" /></Form.Item>}
      <Button htmlType="submit">Ajouter</Button>
    </Form>
  );
}

export default function Modules() {
  const { user } = useAuth();
  const formateur = user.role === 'formateur';
  const [modules, setModules] = useState([]);
  const [domaines, setDomaines] = useState([]);
  const [motifs, setMotifs] = useState({});
  const [form] = Form.useForm();

  const charger = () => api.get('/modules').then((r) => setModules(r.data));
  useEffect(() => {
    charger();
    api.get('/domaines').then((r) => setDomaines(r.data));
  }, []);

  const agir = async (methode, url, data) => {
    try {
      await api[methode](url, data);
      await charger();
      return true;
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
      return false;
    }
  };

  const titre = (texte, url) => (formateur
    ? <Typography.Text strong editable={{ onChange: (t) => t !== texte && agir('put', url, { titre: t }) }}>{texte}</Typography.Text>
    : <Typography.Text strong>{texte}</Typography.Text>);

  const supprimer = (url) => formateur && (
    <Popconfirm title="Supprimer ?" onConfirm={() => agir('delete', url)}>
      <Button type="link" danger size="small">Supprimer</Button>
    </Popconfirm>
  );

  const contenu = (m) => (
    <Space direction="vertical" style={{ width: '100%' }}>
      <div>{titre(m.titre, `/modules/${m.id}`)} {supprimer(`/modules/${m.id}`)}</div>
      <Typography.Text type="secondary">{m.domaine} · {m.formateur}</Typography.Text>
      <div>{m.description}</div>
      {m.statut === 'refuse' && <Alert type="error" message={`Motif du refus : ${m.motif_refus}`} />}
      {m.chapitres.map((c) => (
        <Card key={c.id} size="small" title={titre(c.titre, `/modules/chapitres/${c.id}`)}
          extra={<>{duree(total(c.elements))} {supprimer(`/modules/chapitres/${c.id}`)}</>}>
          {c.elements.map((e) => (
            <div key={e.id} style={{ display: 'flex', justifyContent: 'space-between' }}>
              <span>{e.titre}</span>
              <span>{duree(e.duree_minutes)} {supprimer(`/modules/elements/${e.id}`)}</span>
            </div>
          ))}
          {formateur && <Ajout placeholder="Nouvel élément" avecDuree onAjout={(v) => agir('post', `/modules/chapitres/${c.id}/elements`, v)} />}
        </Card>
      ))}
      {formateur && <Ajout placeholder="Nouveau chapitre" onAjout={(v) => agir('post', `/modules/${m.id}/chapitres`, v)} />}
      {!formateur && (
        <Space wrap>
          <Button type="primary" onClick={() => agir('patch', `/modules/${m.id}/statut`, { statut: 'valide' })}>Valider</Button>
          <Input placeholder="Motif du refus" onChange={(e) => setMotifs({ ...motifs, [m.id]: e.target.value })} />
          <Button danger onClick={() => agir('patch', `/modules/${m.id}/statut`, { statut: 'refuse', motif: motifs[m.id] })}>Refuser</Button>
        </Space>
      )}
    </Space>
  );

  return (
    <Card title={formateur ? 'Mes modules' : 'Contenus pédagogiques'}>
      {formateur && (
        <Form form={form} layout="inline" style={{ gap: 8, marginBottom: 16 }}
          onFinish={async (v) => { if (await agir('post', '/modules', v)) form.resetFields(); }}>
          <Form.Item name="titre" rules={requis}><Input placeholder="Titre du module" /></Form.Item>
          <Form.Item name="domaine_id" rules={requis}>
            <Select placeholder="Domaine" style={{ width: 220 }} options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
          </Form.Item>
          <Form.Item name="description"><Input placeholder="Description" /></Form.Item>
          <Button type="primary" htmlType="submit">Créer le module</Button>
        </Form>
      )}
      <Collapse items={modules.map((m) => ({
        key: m.id,
        label: `${m.titre} — ${duree(total(m.chapitres.flatMap((c) => c.elements)))}`,
        extra: statuts[m.statut],
        children: contenu(m),
      }))} />
    </Card>
  );
}
