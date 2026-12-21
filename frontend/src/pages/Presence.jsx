import { useEffect, useState } from 'react';
import { Button, Modal, message } from 'antd';
import api from '../services/api';
import { ouvrirSocket } from '../services/socket';
import { useAuth } from '../context/AuthContext';

// Affiché sur toutes les pages : reçoit la vérification de présence
export default function Presence() {
  const { user } = useAuth();
  const [demande, setDemande] = useState(null);

  useEffect(() => {
    if (user?.role !== 'apprenant') return;
    const socket = ouvrirSocket();
    socket.on('verification', (v) => setDemande({ ...v, reste: v.delai }));
    return () => socket.disconnect();
  }, [user]);

  useEffect(() => {
    if (!demande) return;
    const minuteur = setTimeout(() => setDemande(demande.reste > 1 ? { ...demande, reste: demande.reste - 1 } : null), 1000);
    return () => clearTimeout(minuteur);
  }, [demande]);

  const confirmer = async () => {
    try {
      await api.post(`/activites/presence/${demande.id}`);
      message.success('Présence confirmée');
    } catch (err) {
      message.error(err.response?.data.erreur || 'Erreur');
    }
    setDemande(null);
  };

  return (
    <Modal open={!!demande} title="Vérification de présence" footer={null} closable={false}>
      <p>Confirmez votre présence pour la séance « {demande?.titre} ».</p>
      <h1>{demande?.reste} s</h1>
      <Button type="primary" block onClick={confirmer}>Je suis présent</Button>
    </Modal>
  );
}
