import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, InputNumber, Popconfirm, Select, Table, message } from 'antd';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { modes } from './SeanceCard';

const requis = [{ required: true, message: 'Obligatoire' }];

export default function MesSeances() {
  const [form] = Form.useForm();
  const [seances, setSeances] = useState([]);
  const [modules, setModules] = useState([]);
  const moduleId = Form.useWatch('module_id', form);

  const charger = () => api.get('/seances/miennes').then((r) => setSeances(r.data));
  useEffect(() => {
    charger();
    api.get('/modules').then((r) => setModules(r.data.filter((m) => m.statut === 'valide')));
  }, []);

  const creer = async (v) => {
    try {
      await api.post('/seances', v);
      message.success('Séance programmée');
      form.resetFields();
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };
  const supprimer = async (id) => { await api.delete(`/seances/${id}`); charger(); };

  const choisi = modules.find((m) => m.id === moduleId);
  const champ = (name, label, saisie) => <Form.Item name={name} label={label} rules={requis}>{saisie}</Form.Item>;

  return (
    <>
      <Card title="Programmer une séance" style={{ marginBottom: 16 }}>
        <Form form={form} layout="vertical" onFinish={creer}>
          {champ('module_id', 'Module validé', <Select onChange={() => form.setFieldValue('elements', [])}
            options={modules.map((m) => ({ value: m.id, label: m.titre }))} />)}
          {champ('elements', 'Chapitres et éléments', <Select mode="multiple" options={(choisi?.chapitres || []).map((c) => ({
            label: c.titre, options: c.elements.map((e) => ({ value: e.id, label: e.titre })),
          }))} />)}
          {champ('date', 'Date', <Input type="date" />)}
          {champ('debut', 'Début', <Input type="time" />)}
          {champ('fin', 'Fin', <Input type="time" />)}
          {champ('tarif', 'Tarif (DH)', <InputNumber min={0} />)}
          {champ('mode', 'Mode', <Select options={Object.entries(modes).map(([value, label]) => ({ value, label }))} />)}
          {champ('places', 'Nombre de places', <InputNumber min={1} precision={0} />)}
          <Button type="primary" htmlType="submit">Programmer</Button>
        </Form>
      </Card>
      <Card title="Mes séances">
        <Table rowKey="id" dataSource={seances} scroll={{ x: true }}
          expandable={{
            expandedRowRender: (s) => (s.inscrits.length
              ? s.inscrits.map((i) => <div key={i.id}>{i.prenom} {i.nom} · {i.email} · {i.telephone} · {modes[i.mode]}</div>)
              : 'Aucun inscrit'),
          }}
          columns={[
            { title: 'Module', dataIndex: 'titre' },
            { title: 'Suivi', render: (_, s) => <Link to={`/suivi/${s.id}`}>QCM et présence</Link> },
            { title: 'Date', dataIndex: 'date' },
            { title: 'Horaires', render: (_, s) => `${s.debut} – ${s.fin}` },
            { title: 'Inscrits', render: (_, s) => `${s.inscrits.length} / ${s.places}` },
            { title: 'Action', render: (_, s) => <Popconfirm title="Supprimer ?" onConfirm={() => supprimer(s.id)}><Button danger size="small">Supprimer</Button></Popconfirm> },
          ]} />
      </Card>
    </>
  );
}
