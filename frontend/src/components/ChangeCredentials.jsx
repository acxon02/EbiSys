import { useState } from 'react';
import { 
  Card, CardHeader, CardContent, TextField, Button, 
  Alert, Box, Divider, Typography, IconButton
} from '@mui/material';
import { Save, LockReset, Close } from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';

const ChangeCredentials = ({ onClose }) => {
  const { user, changeCredentials } = useAuth();
  const [newUsername, setNewUsername] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMensaje(null);
    
    if (!newUsername || !newPassword) {
      setMensaje({ type: 'error', text: 'Usuario y contraseña son obligatorios' });
      return;
    }
    
    if (newPassword !== confirmPassword) {
      setMensaje({ type: 'error', text: 'Las contraseñas no coinciden' });
      return;
    }
    
    if (newPassword.length < 4) {
      setMensaje({ type: 'error', text: 'La contraseña debe tener al menos 4 caracteres' });
      return;
    }
    
    setLoading(true);
    
    try {
      await changeCredentials(newUsername, newPassword);
      setMensaje({ type: 'success', text: 'Credenciales actualizadas correctamente' });
      setNewUsername('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setMensaje(null), 3000);
      // Cerrar después de 2 segundos si fue exitoso
      setTimeout(() => {
        if (onClose) onClose();
      }, 2000);
    } catch {
      setMensaje({ type: 'error', text: 'Error al actualizar credenciales' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
      <CardHeader 
        title="🔐 Cambiar Credenciales" 
        subheader={`Usuario actual: ${user?.username}`}
        avatar={<LockReset color="primary" />}
        action={
          <IconButton onClick={onClose} sx={{ mr: 1 }}>
            <Close />
          </IconButton>
        }
      />
      <Divider />
      <CardContent>
        {mensaje && (
          <Alert severity={mensaje.type} sx={{ mb: 3 }} onClose={() => setMensaje(null)}>
            {mensaje.text}
          </Alert>
        )}
        
        <form onSubmit={handleSubmit}>
          <TextField
            fullWidth
            label="Nuevo usuario"
            value={newUsername}
            onChange={(e) => setNewUsername(e.target.value)}
            sx={{ mb: 2 }}
            placeholder="Ej: admin, tienda, usuario"
          />
          
          <TextField
            fullWidth
            label="Nueva contraseña"
            type="password"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            sx={{ mb: 2 }}
            placeholder="Mínimo 4 caracteres"
          />
          
          <TextField
            fullWidth
            label="Confirmar contraseña"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            sx={{ mb: 3 }}
          />
          
          <Button
            type="submit"
            variant="contained"
            disabled={loading}
            startIcon={<Save />}
            fullWidth
            sx={{ bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a52d5' } }}
          >
            {loading ? 'Guardando...' : 'Actualizar Credenciales'}
          </Button>
        </form>
        
        <Alert severity="warning" sx={{ mt: 3 }}>
          <Typography variant="body2">
            ⚠️ <strong>Importante:</strong> Guarda tus nuevas credenciales en un lugar seguro.
            Si las pierdes, deberás borrar los datos del navegador para restablecer.
          </Typography>
        </Alert>
      </CardContent>
    </Card>
  );
};

export default ChangeCredentials;