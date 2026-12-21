import { Button, Layout, Space } from 'antd';
import { Link, Route, Routes } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import Domaines from './pages/Domaines';
import Formateurs from './pages/Formateurs';
import Profil from './pages/Profil';
import Modules from './pages/Modules';
import Catalogue from './pages/Catalogue';
import MesSeances from './pages/MesSeances';
import MesInscriptions from './pages/MesInscriptions';
import Suivi from './pages/Suivi';
import Activite from './pages/Activite';
import Presence from './pages/Presence';

export default function App() {
  const { user, deconnecter } = useAuth();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <Space size="large">
          <Link to="/" style={{ color: 'white' }}>Centre de formation</Link>
          {user?.role === 'admin' && <><Link to="/domaines">Domaines</Link><Link to="/formateurs">Formateurs</Link><Link to="/modules">Contenus</Link></>}
          {user?.role === 'formateur' && <><Link to="/profil">Mon profil</Link><Link to="/modules">Mes modules</Link><Link to="/seances">Mes séances</Link></>}
          {user?.role === 'apprenant' && <Link to="/inscriptions">Mes inscriptions</Link>}
        </Space>
        {user ? (
          <Button onClick={deconnecter}>Déconnexion</Button>
        ) : (
          <Space><Link to="/connexion">Connexion</Link><Link to="/inscription">Inscription</Link></Space>
        )}
      </Layout.Header>
      <Layout.Content style={{ padding: 24 }}>
        <Routes>
          <Route path="/" element={<Catalogue />} />
          <Route path="/connexion" element={<Connexion />} />
          <Route path="/inscription" element={<Inscription />} />
          {user?.role === 'admin' && <Route path="/domaines" element={<Domaines />} />}
          {user?.role === 'admin' && <Route path="/formateurs" element={<Formateurs />} />}
          {user?.role === 'formateur' && <Route path="/profil" element={<Profil />} />}
          {['admin', 'formateur'].includes(user?.role) && <Route path="/modules" element={<Modules />} />}
          {user?.role === 'formateur' && <Route path="/seances" element={<MesSeances />} />}
          {user?.role === 'apprenant' && <Route path="/inscriptions" element={<MesInscriptions />} />}
          {user?.role === 'formateur' && <Route path="/suivi/:id" element={<Suivi />} />}
          {user?.role === 'apprenant' && <Route path="/activite/:id" element={<Activite />} />}
        </Routes>
        <Presence />
      </Layout.Content>
    </Layout>
  );
}
