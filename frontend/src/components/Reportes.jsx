import { useState, useEffect } from 'react';
import { 
  Card, CardContent, Typography, Box, Table, TableHead, 
  TableRow, TableCell, TableBody, Button, Chip, TextField, 
  Grid, IconButton, FormControl, InputLabel, Select, MenuItem, 
  Dialog, DialogTitle, DialogContent, DialogActions 
} from '@mui/material';
import { 
  Download, Print, PictureAsPdf, Description, Visibility 
} from '@mui/icons-material';
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, 
  ResponsiveContainer 
} from 'recharts';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import api from '../api';

// --- Hook personalizado para manejar la lógica de ventas ---
function useVentas(fechaInicio, fechaFin) {
  const [ventas, setVentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let ignore = false; // Para evitar "race conditions"
    const cargarVentas = async () => {
      setCargando(true);
      setError(null);
      try {
        const res = await api.get('/ventas/');
        if (!ignore) {
          const ventasData = res.data;
          const filtradas = ventasData.filter(venta => {
            const fechaVenta = new Date(venta.fecha).toISOString().split('T')[0];
            return fechaVenta >= fechaInicio && fechaVenta <= fechaFin;
          });
          setVentas(filtradas);
        }
      } catch (err) {
        if (!ignore) {
          console.error("Error cargando ventas:", err);
          setError(err);
        }
      } finally {
        if (!ignore) setCargando(false);
      }
    };

    cargarVentas();

    return () => {
      ignore = true; // Limpieza para evitar actualizar estado si el componente se desmonta
    };
  }, [fechaInicio, fechaFin]); // Dependencias: recarga cuando cambian las fechas

  return { ventas, cargando, error };
}
// -------------------------------------------------------

const Reportes = () => {
  const [fechaInicio, setFechaInicio] = useState(new Date().toISOString().split('T')[0]);
  const [fechaFin, setFechaFin] = useState(new Date().toISOString().split('T')[0]);
  const [tipoReporte, setTipoReporte] = useState('diario');
  const [openDetalle, setOpenDetalle] = useState(false);
  const [ventaSeleccionada, setVentaSeleccionada] = useState(null);
  const [ventasDetalle, setVentasDetalle] = useState([]);

  // Usamos el hook personalizado. Este hook ahora contiene el `useEffect`.
  const { ventas, cargando, error } = useVentas(fechaInicio, fechaFin);

  // Ver detalle de venta (esto sigue siendo un manejador de evento, no un Effect)
  const verDetalle = async (venta) => {
    setVentaSeleccionada(venta);
    try {
      const res = await api.get(`/ventas/${venta.id}/detalles/`);
      setVentasDetalle(res.data);
      setOpenDetalle(true);
    } catch (error) {
      console.error("Error cargando detalle:", error);
    }
  };

  // --- Funciones de exportación (sin cambios) ---
  const exportarExcel = () => {
    const datos = ventas.map(v => ({
      ID: v.id,
      Fecha: new Date(v.fecha).toLocaleString(),
      Total: v.total,
      Items: v.detalles?.length || 0
    }));
    const ws = XLSX.utils.json_to_sheet(datos);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
    XLSX.writeFile(wb, `reporte_ventas_${fechaInicio}_${fechaFin}.xlsx`);
  };

  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.text(`Reporte de Ventas - ${fechaInicio} a ${fechaFin}`, 14, 10);
    
    const tableData = ventas.map(v => [
      v.id,
      new Date(v.fecha).toLocaleDateString(),
      `$${parseFloat(v.total).toFixed(2)}`,
      v.detalles?.length || 0
    ]);
    
    doc.autoTable({
      head: [['ID', 'Fecha', 'Total', 'Items']],
      body: tableData,
      startY: 20,
    });
    
    doc.save(`reporte_ventas_${fechaInicio}_${fechaFin}.pdf`);
  };
  // ---------------------------------------------

  const datosGrafico = () => {
    const ventasPorDia = {};
    ventas.forEach(venta => {
      const fecha = new Date(venta.fecha).toISOString().split('T')[0];
      ventasPorDia[fecha] = (ventasPorDia[fecha] || 0) + parseFloat(venta.total);
    });
    return Object.entries(ventasPorDia).map(([fecha, total]) => ({ fecha, total }));
  };

  const totalVentas = ventas.reduce((sum, v) => sum + (parseFloat(v.total) || 0), 0);
  const promedioVenta = ventas.length > 0 ? totalVentas / ventas.length : 0;

  // Si está cargando, mostramos un indicador
  if (cargando) {
    return <Typography>Cargando reportes...</Typography>;
  }

  // Si hay un error, lo mostramos
  if (error) {
    return <Typography color="error">Error al cargar los datos: {error.message}</Typography>;
  }

  return (
    <Box>
      <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a2e', mb: 1 }}>
        Reportes de Ventas
      </Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 4 }}>
        Historial de ventas y análisis
      </Typography>

      {/* Filtros */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', mb: 3 }}>
        <CardContent>
          <Grid container spacing={2}>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Fecha inicio"
                type="date"
                value={fechaInicio}
                onChange={(e) => setFechaInicio(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <TextField
                fullWidth
                size="small"
                label="Fecha fin"
                type="date"
                value={fechaFin}
                onChange={(e) => setFechaFin(e.target.value)}
                slotProps={{ inputLabel: { shrink: true } }}
              />
            </Grid>
            <Grid item xs={12} md={3}>
              <FormControl fullWidth size="small">
                <InputLabel>Tipo</InputLabel>
                <Select value={tipoReporte} onChange={(e) => setTipoReporte(e.target.value)} label="Tipo">
                  <MenuItem value="diario">Diario</MenuItem>
                  <MenuItem value="semanal">Semanal</MenuItem>
                  <MenuItem value="mensual">Mensual</MenuItem>
                </Select>
              </FormControl>
            </Grid>
            <Grid item xs={12} md={3}>
              {/* El botón Filtrar ahora solo actualiza las fechas, el efecto se encarga del resto */}
              <Button variant="contained" sx={{ bgcolor: '#6c63ff', mr: 1, height: 40 }}>
                Filtrar
              </Button>
              <IconButton onClick={exportarExcel} sx={{ color: '#4caf50' }}><Description /></IconButton>
              <IconButton onClick={exportarPDF} sx={{ color: '#f44336' }}><PictureAsPdf /></IconButton>
              <IconButton onClick={() => window.print()} sx={{ color: '#2196f3' }}><Print /></IconButton>
            </Grid>
          </Grid>
        </CardContent>
      </Card>

      {/* Estadísticas */}
      <Grid container spacing={3} sx={{ mb: 3 }}>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 3, bgcolor: '#6c63ff', color: 'white' }}>
            <CardContent>
              <Typography variant="body2">Total Ventas</Typography>
              <Typography variant="h4">${totalVentas.toFixed(2)}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 3, bgcolor: '#ff6584', color: 'white' }}>
            <CardContent>
              <Typography variant="body2">Número de Ventas</Typography>
              <Typography variant="h4">{ventas.length}</Typography>
            </CardContent>
          </Card>
        </Grid>
        <Grid item xs={12} md={4}>
          <Card sx={{ borderRadius: 3, bgcolor: '#ffb347', color: 'white' }}>
            <CardContent>
              <Typography variant="body2">Promedio por Venta</Typography>
              <Typography variant="h4">${promedioVenta.toFixed(2)}</Typography>
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Gráfico */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)', mb: 3 }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Tendencia de Ventas</Typography>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={datosGrafico()}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="fecha" />
              <YAxis />
              <Tooltip />
              <Line type="monotone" dataKey="total" stroke="#6c63ff" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Tabla de ventas */}
      <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
        <CardContent>
          <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Listado de Ventas</Typography>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                <TableCell>ID</TableCell>
                <TableCell>Fecha</TableCell>
                <TableCell align="right">Total</TableCell>
                <TableCell align="center">Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ventas.map((venta) => (
                <TableRow key={venta.id} hover>
                  <TableCell>#{venta.id}</TableCell>
                  <TableCell>{new Date(venta.fecha).toLocaleString()}</TableCell>
                  <TableCell align="right">${parseFloat(venta.total).toFixed(2)}</TableCell>
                  <TableCell align="center">
                    <Chip label="Completado" size="small" color="success" />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton size="small" onClick={() => verDetalle(venta)}>
                      <Visibility />
                    </IconButton>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Dialog de detalle */}
      <Dialog open={openDetalle} onClose={() => setOpenDetalle(false)} maxWidth="md" fullWidth>
        <DialogTitle>Detalle de Venta #{ventaSeleccionada?.id}</DialogTitle>
        <DialogContent>
          <Table size="small">
            <TableHead>
              <TableRow>
                <TableCell>Producto</TableCell>
                <TableCell align="right">Precio</TableCell>
                <TableCell align="center">Cantidad</TableCell>
                <TableCell align="right">Subtotal</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {ventasDetalle.map((item, idx) => (
                <TableRow key={idx}>
                  <TableCell>{item.producto_nombre || item.producto?.nombre}</TableCell>
                  <TableCell align="right">${parseFloat(item.precio || item.producto?.precio || 0).toFixed(2)}</TableCell>
                  <TableCell align="center">{item.cantidad}</TableCell>
                  <TableCell align="right">${parseFloat(item.subtotal || 0).toFixed(2)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDetalle(false)}>Cerrar</Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default Reportes;