import { useEffect, useState } from 'react';
import { Button, Card, Form, Input, Radio, Select, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const requis = [{ required: true, message: 'Champ obligatoire' }];

export default function Inscription() {
  const [form] = Form.useForm();
  const role = Form.useWatch('role', form);
  const navigate = useNavigate();
  const [domaines, setDomaines] = useState([]);
  const [photo, setPhoto] = useState(null);
  useEffect(() => { api.get('/domaines').then((r) => setDomaines(r.data)); }, []);

  const envoyer = async (v) => {
    if (v.role === 'formateur' && !photo) return message.error('Ajoutez une photo de profil');
    try {
      await api.post('/auth/inscription', v);
      // Le formateur envoie ensuite sa photo et ses spécialités
      if (v.role === 'formateur') {
        const { data } = await api.post('/auth/connexion', v);
        const profil = new FormData();
        profil.append('qualifications', v.qualifications);
        profil.append('experiences', v.experiences);
        profil.append('domaines', JSON.stringify(v.domaines));
        profil.append('photo', photo);
        await api.put('/formateurs/moi', profil, { headers: { Authorization: `Bearer ${data.token}` } });
      }
      message.success('Compte créé, connectez-vous');
      navigate('/connexion');
    } catch (err) {
      message.error(err.response?.data.erreur || 'Serveur injoignable');
    }
  };

  return (
    <Card title="Inscription" style={{ maxWidth: 480, margin: '40px auto' }}>
      <Form form={form} layout="vertical" onFinish={envoyer} initialValues={{ role: 'apprenant' }}>
        <Form.Item name="role" label="Je suis">
          <Radio.Group options={[{ label: 'Apprenant', value: 'apprenant' }, { label: 'Formateur', value: 'formateur' }]} />
        </Form.Item>
        <Form.Item name="nom" label="Nom" rules={requis}><Input /></Form.Item>
        <Form.Item name="prenom" label="Prénom" rules={requis}><Input /></Form.Item>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}><Input /></Form.Item>
        <Form.Item name="telephone" label="Téléphone" rules={requis}><Input /></Form.Item>
        <Form.Item name="motDePasse" label="Mot de passe" rules={[{ required: true, min: 6 }]}><Input.Password /></Form.Item>
        {role === 'formateur' && (
          <>
            <Form.Item label="Photo de profil (JPG ou PNG, 2 Mo maximum)" required>
              <input type="file" accept="image/jpeg,image/png" onChange={(e) => setPhoto(e.target.files[0])} />
            </Form.Item>
            <Form.Item name="domaines" label="Domaines et spécialités" rules={requis}>
              <Select mode="multiple" options={domaines.map((d) => ({ value: d.id, label: d.nom }))} />
            </Form.Item>
            <Form.Item name="qualifications" label="Qualifications" rules={requis}><Input.TextArea /></Form.Item>
            <Form.Item name="experiences" label="Expériences" rules={requis}><Input.TextArea /></Form.Item>
          </>
        )}
        <Button type="primary" htmlType="submit" block>Créer mon compte</Button>
      </Form>
    </Card>
  );
}
