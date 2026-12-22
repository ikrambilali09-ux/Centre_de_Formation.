import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { Button, Card, Form, Input, InputNumber, Rate, Select, Space, Table, Tabs, Tag, message } from 'antd';
import api from '../services/api';
import { ouvrirSocket } from '../services/socket';

const requis = [{ required: true, message: 'Obligatoire' }];

export default function Suivi() {
  const { id } = useParams();
  const [d, setD] = useState(null);
  const [form] = Form.useForm();

  const charger = () => api.get(`/activites/${id}/suivi`).then((r) => setD(r.data));
  useEffect(() => {
    charger();
    const socket = ouvrirSocket();
    socket.on('presence', charger);
    return () => socket.disconnect();
  }, [id]);

  const agir = async (action) => {
    try {
      const r = await action();
      message.success(r.data.message);
      charger();
      return true;
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
      return false;
    }
  };
  const ajouter = async (v) => {
    const data = { ...v, propositions: v.propositions.filter(Boolean) };
    data.bonne = data.propositions.indexOf(v.propositions[v.bonne]);
    if (await agir(() => api.post(`/activites/${id}/questions`, data))) form.resetFields();
  };

  if (!d) return null;
  const present = (v, a) => d.presences.some((p) => p.verification_id === v.id && p.apprenant_id === a.id);

  // Totaux de la dernière vérification lancée
  const derniere = d.verifications[d.verifications.length - 1];
  const presents = derniere ? d.apprenants.filter((a) => present(derniere, a)).length : 0;

  const qcm = (
    <>
      {d.questions.map((q) => (
        <Card key={q.id} size="small" title={`${q.enonce} (${q.points} pt)`}
          extra={<Button danger size="small" onClick={() => agir(() => api.delete(`/activites/${id}/questions/${q.id}`))}>Supprimer</Button>}>
          {q.propositions.map((p) => <div key={p.id}>{p.correcte ? '✅' : '▫️'} {p.texte}</div>)}
        </Card>
      ))}
      <Form form={form} layout="vertical" onFinish={ajouter} initialValues={{ points: 1 }} style={{ marginTop: 16 }}>
        <Form.Item name="enonce" label="Énoncé" rules={requis}><Input /></Form.Item>
        {[0, 1, 2, 3].map((i) => (
          <Form.Item key={i} name={['propositions', i]} label={`Proposition ${i + 1}`} rules={i < 2 ? requis : []}><Input /></Form.Item>
        ))}
        <Form.Item name="bonne" label="Bonne réponse" rules={requis}>
          <Select options={[0, 1, 2, 3].map((i) => ({ value: i, label: `Proposition ${i + 1}` }))} />
        </Form.Item>
        <Form.Item name="points" label="Points" rules={requis}><InputNumber min={1} precision={0} /></Form.Item>
        <Button type="primary" htmlType="submit">Ajouter la question</Button>
      </Form>
    </>
  );

  const resultats = (
    <>
      <Table rowKey="id" title={() => 'Résultats des QCM'} dataSource={d.resultats} pagination={false}
        columns={[{ title: 'Apprenant', dataIndex: 'nom' }, { title: 'Score', dataIndex: 'score' }]} />
      <Table rowKey="id" title={() => `Évaluations — moyenne : ${d.moyenne.toFixed(1)} / 5`} dataSource={d.evaluations} pagination={false}
        columns={[{ title: 'Apprenant', dataIndex: 'nom' }, { title: 'Note', render: (_, e) => <Rate disabled value={e.note} /> },
          { title: 'Commentaire', dataIndex: 'commentaire' }]} />
    </>
  );

  const presence = (
    <>
      <Button type="primary" onClick={() => agir(() => api.post(`/activites/${id}/verification`))}>Lancer la vérification</Button>
      {derniere && (
        <Space style={{ marginLeft: 16 }}>
          <Tag color="green">Présents : {presents}</Tag>
          <Tag color="red">Sans réponse : {d.apprenants.length - presents}</Tag>
        </Space>
      )}
      <Table rowKey="id" dataSource={d.apprenants} scroll={{ x: true }} style={{ marginTop: 16 }} columns={[
        { title: 'Apprenant (à distance)', dataIndex: 'nom' },
        ...d.verifications.map((v) => ({ title: v.heure, key: v.id, render: (_, a) => (present(v, a) ? '✅ Présent' : '❌ Sans réponse') })),
        { title: 'Taux de réponse', render: (_, a) => (d.verifications.length
          ? `${Math.round((100 * d.verifications.filter((v) => present(v, a)).length) / d.verifications.length)} %` : '—') },
      ]} />
    </>
  );

  return (
    <Card title={`Suivi : ${d.titre}`}>
      <Tabs items={[
        { key: 'qcm', label: 'QCM', children: qcm },
        { key: 'resultats', label: 'Résultats et évaluations', children: resultats },
        { key: 'presence', label: 'Présence', children: presence },
      ]} />
    </Card>
  );
}
