import axios from 'axios';

// CAMBIA ESTA IP POR LA QUE OBTUVISTE DE ipconfig
const IP_LOCAL = '127.0.0.1';  // ← COLOCA AQUÍ TU IP REAL
const PUERTO_BACKEND = 8000;

const API_URL = `http://${IP_LOCAL}:${PUERTO_BACKEND}/api/`;

const api = axios.create({
  baseURL: API_URL,
  timeout: 30000,
});

api.interceptors.response.use(
  response => response,
  error => {
    console.error('❌ API Error:', error.message);
    if (error.code === 'ERR_NETWORK') {
      alert('⚠️ No se puede conectar al servidor');
    }
    return Promise.reject(error);
  }
);

export default api;