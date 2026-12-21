import { Button, Card, Form, Input, Radio, message } from 'antd';
import { useNavigate } from 'react-router-dom';
import api from '../services/api';

const requis = [{ required: true, message: 'Champ obligatoire' }];

export default function Inscription() {
  const [form] = Form.useForm();
  const role = Form.useWatch('role', form);
  const navigate = useNavigate();

  const envoyer = async (valeurs) => {
    try {
      await api.post('/auth/inscription', valeurs);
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
            <Form.Item name="qualifications" label="Qualifications" rules={requis}><Input.TextArea /></Form.Item>
            <Form.Item name="experiences" label="Expériences" rules={requis}><Input.TextArea /></Form.Item>
          </>
        )}
        <Button type="primary" htmlType="submit" block>Créer mon compte</Button>
      </Form>
    </Card>
  );
}
