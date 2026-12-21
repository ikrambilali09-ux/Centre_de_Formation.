import { Button, Layout, Space, Typography } from 'antd';
import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import Domaines from './pages/Domaines';
import Formateurs from './pages/Formateurs';
import Profil from './pages/Profil';

export default function App() {
  const { user, deconnecter } = useAuth();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Space size="large">
          <Link to="/" style={{ color: 'white' }}>Centre de formation</Link>
          {user?.role === 'admin' && <><Link to="/domaines">Domaines</Link><Link to="/formateurs">Formateurs</Link></>}
          {user?.role === 'formateur' && <Link to="/profil">Mon profil</Link>}
        </Space>
        {user ? (
          <Button onClick={deconnecter}>Déconnexion</Button>
        ) : (
          <Space><Link to="/connexion">Connexion</Link><Link to="/inscription">Inscription</Link></Space>
        )}
      </Layout.Header>
      <Layout.Content style={{ padding: 24 }}>
        <Routes>
          <Route path="/" element={<Typography.Title level={3}>
            {user ? `Bienvenue ${user.prenom} (${user.role})` : 'Bienvenue'}
          </Typography.Title>} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Inscription />} />
          {user?.role === 'admin' && <Route path="/domaines" element={<Domaines />} />}
          {user?.role === 'admin' && <Route path="/formateurs" element={<Formateurs />} />}
          {user?.role === 'formateur' && <Route path="/profil" element={<Profil />} />}
        </Routes>
      </Layout.Content>
    </Layout>
  );
}
