import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, Popconfirm, Select, Space, Table, Typography, message } from 'antd';
import api from '../services/api';

export default function Domaines() {
  const [domaines, setDomaines] = useState([]);
  const [form] = Form.useForm();

  const charger = () => api.get('/domaines').then((r) => setDomaines(r.data));
  useEffect(() => { charger(); }, []);

  const agir = async (action) => {
    try {
      await action();
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };
  const ajouter = (v) => agir(async () => { await api.post('/domaines', v); form.resetFields(); });

  const parents = domaines.filter((d) => !d.parent_id);
  const arbre = parents.map((p) => {
    const enfants = domaines.filter((d) => d.parent_id === p.id);
    return { ...p, children: enfants.length ? enfants : undefined };
  });

  return (
    <Card title="Gestion des domaines">
      <Form form={form} layout="inline" onFinish={ajouter} style={{ marginBottom: 16, gap: 8 }}>
        <Form.Item name="nom" rules={[{ required: true, message: 'Nom obligatoire' }]}>
          <Input placeholder="Nom" />
        </Form.Item>
        <Form.Item name="parent_id">
          <Select allowClear placeholder="Domaine parent (facultatif)" style={{ width: 240 }}
            options={parents.map((p) => ({ value: p.id, label: p.nom }))} />
        </Form.Item>
        <Button type="primary" htmlType="submit">Ajouter</Button>
      </Form>
      <Table rowKey="id" dataSource={arbre} pagination={false} columns={[
        {
          title: 'Domaine (cliquez sur le crayon pour renommer)',
          render: (_, d) => (
            <Typography.Text editable={{ onChange: (nom) => nom !== d.nom && agir(() => api.put(`/domaines/${d.id}`, { nom })) }}>
              {d.nom}
            </Typography.Text>
          ),
        },
        {
          title: 'Action', width: 120,
          render: (_, d) => (
            <Space>
              <Popconfirm title="Supprimer ?" onConfirm={() => agir(() => api.delete(`/domaines/${d.id}`))}>
                <Button danger size="small">Supprimer</Button>
              </Popconfirm>
            </Space>
          ),
        },
      ]} />
    </Card>
  );
}
