import { useEffect, useState } from 'react';
import { Button, Col, Empty, Input, InputNumber, Row, Select, Space, message } from 'antd';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import SeanceCard, { modes } from './SeanceCard';
import Hero from './Hero';
import InscriptionSeance from './InscriptionSeance';

export default function Catalogue() {
  const { user } = useAuth();
  const [aInscrire, setAInscrire] = useState(null);
  const [seances, setSeances] = useState([]);
  const [domaines, setDomaines] = useState([]);
  const [f, setF] = useState({});
  const [choix, setChoix] = useState({});

  const charger = () => api.get('/seances').then((r) => setSeances(r.data));
  useEffect(() => {
    charger();
    api.get('/domaines').then((r) => setDomaines(r.data));
  }, []);

  const inscrire = async (s) => {
    if (!user) return setAInscrire(s);
    try {
      await api.post(`/seances/${s.id}/inscription`, { mode: choix[s.id] });
      message.success('Inscription confirmée');
      charger();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };

  const mot = (f.mot || '').toLowerCase();
  const resultats = seances.filter((s) =>
    (!f.domaine || s.domaine_id === f.domaine || s.parent_id === f.domaine) &&
    (!mot || [s.titre, s.description, ...s.programme.map((e) => `${e.chapitre} ${e.titre}`)].join(' ').toLowerCase().includes(mot)) &&
    (f.tarif == null || Number(s.tarif) <= f.tarif) &&
    (!f.date || s.date === f.date) &&
    (!f.formateur || s.formateur_id === f.formateur) &&
    (!f.mode || s.mode === f.mode || s.mode === 'les_deux'));
  const maj = (cle) => (valeur) => setF({ ...f, [cle]: valeur });
  const formateurs = [...new Map(seances.map((s) => [s.formateur_id, { value: s.formateur_id, label: s.formateur }])).values()];

  return (
    <>
      <Hero seances={seances} />
      <Space wrap style={{ marginBottom: 16 }}>
        <Input.Search placeholder="Mot-clé" allowClear onChange={(e) => maj('mot')(e.target.value)} />
        <Select allowClear placeholder="Domaine / sous-domaine" style={{ width: 220 }} onChange={maj('domaine')}
          options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
        <Select allowClear placeholder="Formateur" style={{ width: 180 }} onChange={maj('formateur')} options={formateurs} />
        <Select allowClear placeholder="Mode" style={{ width: 150 }} onChange={maj('mode')}
          options={['presentiel', 'distance'].map((v) => ({ value: v, label: modes[v] }))} />
        <InputNumber min={0} placeholder="Tarif max" onChange={maj('tarif')} />
        <Input type="date" onChange={(e) => maj('date')(e.target.value)} />
      </Space>
      {!resultats.length && <Empty description="Aucune séance trouvée" />}
      <Row gutter={[16, 16]}>
        {resultats.map((s) => (
          <Col key={s.id} xs={24} md={12} xl={8}>
            <SeanceCard s={s}>
              {(!user || user.role === 'apprenant') && (
                <Space>
                  {user && s.mode === 'les_deux' && (
                    <Select placeholder="Mode" style={{ width: 140 }} onChange={(v) => setChoix({ ...choix, [s.id]: v })}
                      options={['presentiel', 'distance'].map((v) => ({ value: v, label: modes[v] }))} />
                  )}
                  <Button type="primary" disabled={s.restantes <= 0} onClick={() => inscrire(s)}>
                    {s.restantes <= 0 ? 'Complet' : "S'inscrire"}
                  </Button>
                </Space>
              )}
            </SeanceCard>
          </Col>
        ))}
      </Row>
      {aInscrire && <InscriptionSeance seance={aInscrire} onFermer={() => setAInscrire(null)} onInscrit={charger} />}
    </>
  );
}
