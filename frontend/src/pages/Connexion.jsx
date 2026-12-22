import { Button, Card, Form, Input, message } from 'antd';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';

export default function Connexion() {
  const { connecter } = useAuth();
  const navigate = useNavigate();

  const envoyer = async (valeurs) => {
    try {
      const { data } = await api.post('/auth/connexion', valeurs);
      connecter(data);
      navigate('/');
    } catch (err) {
      message.error(err.response?.data.erreur || 'Serveur injoignable');
    }
  };

  return (
    <Card title="Connexion" style={{ maxWidth: 420, margin: '40px auto' }}>
      <Form layout="vertical" onFinish={envoyer}>
        <Form.Item name="email" label="Email" rules={[{ required: true, type: 'email' }]}>
          <Input />
        </Form.Item>
        <Form.Item name="motDePasse" label="Mot de passe" rules={[{ required: true }]}>
          <Input.Password />
        </Form.Item>
        <Button type="primary" htmlType="submit" block>Se connecter</Button>
      </Form>
      <p>Pas de compte ? <Link to="/inscription">S'inscrire</Link></p>
    </Card>
  );
}
