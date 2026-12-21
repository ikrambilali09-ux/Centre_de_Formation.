import { useEffect, useState } from 'react';
import { Button, Card, Input, Popconfirm, Table, Tag, message } from 'antd';
import api from '../services/api';

export default function Utilisateurs() {
  const [liste, setListe] = useState([]);
  const [mot, setMot] = useState('');
  const charger = () => api.get('/tableau/utilisateurs').then((r) => setListe(r.data));
  useEffect(() => { charger(); }, []);

  const supprimer = async (id) => {
    try {
      await api.delete(`/tableau/utilisateurs/${id}`);
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };
  const filtres = liste.filter((u) => `${u.nom} ${u.prenom} ${u.email}`.toLowerCase().includes(mot.toLowerCase()));

  return (
    <Card title="Gestion des utilisateurs">
      <Input.Search placeholder="Rechercher" allowClear onChange={(e) => setMot(e.target.value)} style={{ maxWidth: 300, marginBottom: 16 }} />
      <Table rowKey="id" dataSource={filtres} scroll={{ x: true }} columns={[
        { title: 'Nom', render: (_, u) => `${u.prenom} ${u.nom}` },
        { title: 'Email', dataIndex: 'email' },
        { title: 'Téléphone', dataIndex: 'telephone' },
        { title: 'Rôle', render: (_, u) => <Tag>{u.role}</Tag> },
        {
          title: 'Action',
          render: (_, u) => u.role !== 'admin' && (
            <Popconfirm title="Supprimer ce compte et toutes ses données ?" onConfirm={() => supprimer(u.id)}>
              <Button danger size="small">Supprimer</Button>
            </Popconfirm>
          ),
        },
      ]} />
    </Card>
  );
}
