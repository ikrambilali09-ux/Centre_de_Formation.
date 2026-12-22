import { Button, ConfigProvider, Layout, Menu, Space } from 'antd';
import frFR from 'antd/locale/fr_FR';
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
import './index.css';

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
      token: {
        colorPrimary: '#78283f',
        colorInfo: '#73515d',
        colorSuccess: '#49745a',
        colorWarning: '#a66b35',
        colorError: '#a53f4b',
        colorTextBase: '#39272d',
        colorTextSecondary: '#745e62',
        colorBgBase: '#f7f1e8',
        colorBgContainer: '#fff9f2',
        colorBgElevated: '#fff9f2',
        colorBorder: '#e4d3d0',
        colorBorderSecondary: '#e4d3d0',
        borderRadius: 10,
        fontFamily: 'Aptos, "Segoe UI", sans-serif',
      },
    }}>
      <Layout className="app-shell">
        <Layout.Header className="app-header">
          <Link className="app-brand" to="/" aria-label="Accueil du Centre de formation">
            <span className="app-brand-mark" aria-hidden="true">CF</span>
            <span className="app-brand-name">Centre de formation</span>
          </Link>
          <Menu className="app-menu" mode="horizontal" selectedKeys={[pathname]}
            items={liens.map(([chemin, titre]) => ({ key: chemin, label: <Link to={chemin}>{titre}</Link> }))} />
          {user ? <Button className="header-action" onClick={deconnecter}>Déconnexion</Button> : (
            <Space className="header-actions">
              <Link to="/connexion"><Button>Connexion</Button></Link>
              <Link to="/inscription"><Button type="primary">Inscription</Button></Link>
            </Space>
          )}
        </Layout.Header>
        <Layout.Content className="app-content">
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
        <Layout.Footer className="app-footer">Centre de formation</Layout.Footer>
      </Layout>
    </ConfigProvider>
  );
}
