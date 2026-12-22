import { Button, Form, Input, Modal, Select, message } from 'antd';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import { modes } from './SeanceCard';

const requis = [{ required: true, message: 'Champ obligatoire' }];

// Formulaire du visiteur : crée son espace personnel puis l'inscrit à la séance
export default function InscriptionSeance({ seance, onFermer, onInscrit }) {
  const { connecter } = useAuth();

  const envoyer = async (v) => {
    try {
      // Si l'email existe déjà, on essaie simplement de se connecter
      await api.post('/auth/inscription', { ...v, role: 'apprenant' })
        .catch((err) => { if (err.response?.status !== 409) throw err; });
      const { data } = await api.post('/auth/connexion', v);
      await api.post(`/seances/${seance.id}/inscription`, { mode: v.mode },
        { headers: { Authorization: `Bearer ${data.token}` } });
      connecter(data);
      message.success('Inscription confirmée');
      onInscrit();
      onFermer();
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
  };

  const choix = seance.mode === 'les_deux' ? ['presentiel', 'distance'] : [seance.mode];
  return (
    <Modal open title={`Inscription : ${seance.titre}`} footer={null} onCancel={onFermer}>
      <Form layout="vertical" onFinish={envoyer} initialValues={{ mode: choix.length === 1 ? choix[0] : undefined }}>
        <Form.Item name="nom" label="Nom" rules={requis}><Input /></Form.Item>
        <Form.Item name="prenom" label="Prénom" rules={requis}><Input /></Form.Item>
        <Form.Item name="email" label="Adresse e-mail" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
        <Form.Item name="telephone" label="Numéro de téléphone" rules={requis}><Input /></Form.Item>
        <Form.Item name="mode" label="Mode de participation" rules={requis}>
          <Select options={choix.map((v) => ({ value: v, label: modes[v] }))} />
        </Form.Item>
        <Form.Item name="motDePasse" label="Mot de passe (pour votre espace personnel)" rules={[{ required: true, min: 6 }]}>
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>Confirmer mon inscription</Button>
      </Form>
    </Modal>
  );
}
