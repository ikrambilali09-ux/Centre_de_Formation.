import { useEffect, useState } from 'react';
import { Card, Col, Row, Statistic, Table, Typography } from 'antd';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Tableau() {
  const { user } = useAuth();
  const [d, setD] = useState(null);
  useEffect(() => { api.get('/tableau').then((r) => setD(r.data)); }, []);

  if (!d) return null;
  return (
    <>
      <Typography.Title level={3}>Bonjour {user.prenom}</Typography.Title>
      <Row gutter={[16, 16]}>
        {Object.entries(d.chiffres).map(([titre, valeur]) => (
          <Col key={titre} xs={12} md={8} xl={4}><Card><Statistic title={titre} value={valeur} /></Card></Col>
        ))}
        {Object.entries(d.listes).map(([titre, lignes]) => (
          <Col key={titre} xs={24} lg={12}>
            <Card title={titre}>
              <Table rowKey={(l) => JSON.stringify(l)} dataSource={lignes} size="small" pagination={{ pageSize: 5 }}
                scroll={{ x: true }}
                columns={[...(lignes[0]?.nom ? [{ title: 'Apprenant', dataIndex: 'nom' }] : []), { title: 'Module', dataIndex: 'titre' }, { title: 'Date', dataIndex: 'date' }, { title: '', dataIndex: 'valeur' }]} />
            </Card>
          </Col>
        ))}
      </Row>
    </>
  );
}
