import { Button, ConfigProvider, Layout, Menu, Space } from 'antd';
import frFR from 'antd/locale/fr_FR';
import './theme.css';
import { Link, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import Catalogue from './pages/Catalogue';
import Connexion from './pages/Connexion';
import Inscription from './pages/Inscription';
import Tableau from './pages/Tableau';
import Utilisateurs from './pages/Utilisateurs';
import Domaines from './pages/Domaines';
import Formateurs from './pages/Formateurs';
import Profil from './pages/Profil';
import Modules from './pages/Modules';
import MesSeances from './pages/MesSeances';
import MesInscriptions from './pages/MesInscriptions';
import Suivi from './pages/Suivi';
import Activite from './pages/Activite';
import Presence from './pages/Presence';

// Les pages de chaque rôle : [chemin, titre dans le menu, composant]
const pages = {
  admin: [['/tableau', 'Tableau de bord', Tableau], ['/utilisateurs', 'Utilisateurs', Utilisateurs],
    ['/domaines', 'Domaines', Domaines], ['/formateurs', 'Formateurs', Formateurs], ['/modules', 'Contenus', Modules]],
  formateur: [['/tableau', 'Tableau de bord', Tableau], ['/profil', 'Mon profil', Profil],
    ['/modules', 'Mes modules', Modules], ['/seances', 'Mes séances', MesSeances]],
  apprenant: [['/tableau', 'Tableau de bord', Tableau], ['/inscriptions', 'Mes inscriptions', MesInscriptions]],
};

export default function App() {
  const { user, deconnecter } = useAuth();
  const { pathname } = useLocation();
  const mesPages = pages[user?.role] || [];
  const liens = [['/', 'Formations'], ...mesPages];

  return (
    <ConfigProvider locale={frFR} theme={{
      token: { colorPrimary: '#3B1F5C', colorLink: '#A8326B', borderRadius: 16, fontFamily: 'Manrope, sans-serif' },
      components: { Layout: { headerBg: '#fff', bodyBg: '#FBF7FC', footerBg: '#FBF7FC' } },
    }}>
      <Layout style={{ minHeight: '100vh' }}>
        <Layout.Header style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
          <b className="marque" style={{ fontSize: 26, whiteSpace: 'nowrap' }}>Centre de formation</b>
          <Menu mode="horizontal" selectedKeys={[pathname]} style={{ flex: 1, minWidth: 0 }}
            items={liens.map(([chemin, titre]) => ({ key: chemin, label: <Link to={chemin}>{titre}</Link> }))} />
          {user ? <Button onClick={deconnecter}>Déconnexion</Button> : (
            <Space>
              <Link to="/connexion"><Button>Connexion</Button></Link>
              <Link to="/inscription"><Button type="primary">Inscription</Button></Link>
            </Space>
          )}
        </Layout.Header>
        <Layout.Content style={{ padding: 24, width: '100%', maxWidth: 1200, margin: '0 auto' }}>
          <Routes>
            <Route path="/" element={<Catalogue />} />
            <Route path="/connexion" element={<Connexion />} />
            <Route path="/inscription" element={<Inscription />} />
            {mesPages.map(([chemin, , Page]) => <Route key={chemin} path={chemin} element={<Page />} />)}
            {user?.role === 'formateur' && <Route path="/suivi/:id" element={<Suivi />} />}
            {user?.role === 'apprenant' && <Route path="/activite/:id" element={<Activite />} />}
          </Routes>
          <Presence />
        </Layout.Content>
        <Layout.Footer style={{ textAlign: 'center' }}>Centre de formation · Projet React</Layout.Footer>
      </Layout>
    </ConfigProvider>
  );
}
