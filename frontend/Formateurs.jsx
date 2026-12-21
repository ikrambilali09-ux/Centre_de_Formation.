import { useEffect, useState } from 'react';
import { Avatar, Button, Card, Space, Table, Tag } from 'antd';
import api from '../services/api';

export const statuts = {
  en_attente: <Tag color="orange">En attente</Tag>,
  valide: <Tag color="green">Validé</Tag>,
  refuse: <Tag color="red">Refusé</Tag>,
};

export default function Formateurs() {
  const [liste, setListe] = useState([]);
  const charger = () => api.get('/formateurs').then((r) => setListe(r.data));
  useEffect(() => { charger(); }, []);

  const changer = async (id, statut) => {
    await api.patch(`/formateurs/${id}/statut`, { statut });
    charger();
  };

  return (
    <Card title="Validation des formateurs">
      <Table rowKey="id" dataSource={liste} scroll={{ x: true }}
        expandable={{
          expandedRowRender: (f) => (
            <>
              <p>Téléphone : {f.telephone}</p>
              <p>Qualifications : {f.qualifications}</p>
              <p>Expériences : {f.experiences}</p>
            </>
          ),
        }}
        columns={[
          { title: 'Photo', render: (_, f) => <Avatar src={f.photo && `http://localhost:5000/uploads/${f.photo}`}>{f.prenom[0]}</Avatar> },
          { title: 'Nom', render: (_, f) => `${f.prenom} ${f.nom}` },
          { title: 'Email', dataIndex: 'email' },
          { title: 'Spécialités', dataIndex: 'specialites' },
          { title: 'Statut', render: (_, f) => statuts[f.statut] },
          {
            title: 'Actions',
            render: (_, f) => (
              <Space>
                <Button size="small" type="primary" onClick={() => changer(f.id, 'valide')}>Valider</Button>
                <Button size="small" danger onClick={() => changer(f.id, 'refuse')}>Refuser</Button>
              </Space>
            ),
          },
        ]} />
    </Card>
  );
}
