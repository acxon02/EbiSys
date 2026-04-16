// Obtener la IP del servidor automáticamente
const getApiUrl = () => {
  // Si estamos en localhost (PC misma)
  if (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1') {
    return 'http://localhost:8000/api/';
  }
  
  // Si estamos en red local (celular u otra PC)
  // Usa la misma IP del servidor pero cambiando el puerto
  const hostname = window.location.hostname;
  return `http://${hostname}:8000/api/`;
};

export const API_URL = getApiUrl();