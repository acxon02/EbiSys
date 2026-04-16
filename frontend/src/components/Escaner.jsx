import { useState, useRef, useEffect } from 'react';
import { Box, Typography, Button, Alert, Paper, CircularProgress } from '@mui/material';
import { QrCodeScanner, Close } from '@mui/icons-material';
import { Html5Qrcode } from 'html5-qrcode';

const Escaner = ({ onScanSuccess }) => {
  const [isScanning, setIsScanning] = useState(false);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const scannerRef = useRef(null);
  const containerId = 'qr-reader-container';

  const iniciarEscanner = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const html5QrCode = new Html5Qrcode(containerId);
      scannerRef.current = html5QrCode;

      await html5QrCode.start(
        { facingMode: "environment" },
        {
          fps: 10,
          qrbox: { width: 250, height: 250 },
        },
        (decodedText) => {
          // Escaneo exitoso
          onScanSuccess(decodedText);
          detenerEscanner();
          if (navigator.vibrate) navigator.vibrate(200);
        },
        (errorMessage) => {
          // Ignorar errores de no encontrar código
          if (!errorMessage.includes("No QR code found")) {
            console.warn(errorMessage);
          }
        }
      );
      setIsScanning(true);
    } catch (err) {
      console.error("Error:", err);
      setError("No se pudo acceder a la cámara. Verifica los permisos.");
    } finally {
      setLoading(false);
    }
  };

  const detenerEscanner = async () => {
    if (scannerRef.current) {
      try {
        await scannerRef.current.stop();
        scannerRef.current.clear();
      } catch (err) {
        console.warn(err);
      }
      scannerRef.current = null;
      setIsScanning(false);
    }
  };

  useEffect(() => {
    return () => {
      if (scannerRef.current) {
        scannerRef.current.stop().catch(() => {});
      }
    };
  }, []);

  if (!isScanning) {
    return (
      <Box sx={{ textAlign: 'center', py: 2 }}>
        <Button
          fullWidth
          variant="contained"
          startIcon={<QrCodeScanner />}
          onClick={iniciarEscanner}
          disabled={loading}
          sx={{ mb: 2, py: 1.5 }}
          size="large"
        >
          {loading ? <CircularProgress size={24} /> : '📷 Abrir escáner'}
        </Button>
        {error && (
          <Alert severity="error" onClose={() => setError(null)}>
            {error}
          </Alert>
        )}
        <Typography variant="caption" color="text.secondary">
          💡 Apunta al código QR o código de barras
        </Typography>
      </Box>
    );
  }

  return (
    <Paper sx={{ p: 2, position: 'relative' }}>
      <Button
        variant="outlined"
        color="error"
        size="small"
        startIcon={<Close />}
        onClick={detenerEscanner}
        sx={{ position: 'absolute', top: 8, right: 8, zIndex: 1, bgcolor: 'white' }}
      >
        Cerrar
      </Button>
      <div id={containerId} style={{ width: '100%', minHeight: '350px' }} />
      <Typography variant="caption" color="text.secondary" sx={{ display: 'block', mt: 1, textAlign: 'center' }}>
        🔍 Acerca el código a la cámara
      </Typography>
    </Paper>
  );
};

export default Escaner;