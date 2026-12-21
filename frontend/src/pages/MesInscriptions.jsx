import { useEffect, useState } from 'react';
import { Col, Empty, Row, Tag } from 'antd';
import { Link } from 'react-router-dom';
import api from '../services/api';
import SeanceCard, { modes } from './SeanceCard';

export default function MesInscriptions() {
  const [liste, setListe] = useState([]);
  useEffect(() => { api.get('/seances/inscriptions').then((r) => setListe(r.data)); }, []);

  if (!liste.length) return <Empty description="Aucune inscription" />;
  return (
    <Row gutter={[16, 16]}>
      {liste.map((s) => (
        <Col key={s.id} xs={24} md={12} xl={8}>
          <SeanceCard s={s}><Tag color="green">Inscrit : {modes[s.mon_mode]}</Tag> <Link to={`/activite/${s.id}`}>QCM et évaluation</Link></SeanceCard>
        </Col>
      ))}
    </Row>
  );
}
