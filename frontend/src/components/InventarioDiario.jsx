import { useState, useEffect, useRef } from 'react';
import { 
  Card, CardHeader, CardContent, Table, TableHead, TableRow, 
  TableCell, TableBody, Button, Alert, Box, Divider, TextField, 
  IconButton, Typography, Dialog, DialogTitle, DialogContent, 
  DialogActions, Chip, Paper, Grid, ToggleButton, ToggleButtonGroup
} from '@mui/material';
import { 
  Add, Remove, Refresh, Search, Print, Delete, CompareArrows, 
  Inventory, QrCodeScanner, CheckCircle, Warning, Error as ErrorIcon
} from '@mui/icons-material';
import api from '../api';

const InventarioDiario = () => {
  const [productos, setProductos] = useState([]);
  const [productosEscaneados, setProductosEscaneados] = useState([]);
  const [mensaje, setMensaje] = useState(null);
  const [loading, setLoading] = useState(true);
  const [escaneando, setEscaneando] = useState(false);
  const [codigoEscaneado, setCodigoEscaneado] = useState('');
  const [openComparacion, setOpenComparacion] = useState(false);
  const [resultadoComparacion, setResultadoComparacion] = useState([]);
  const [modoComparacion, setModoComparacion] = useState('escaneados'); // 'escaneados' o 'todos'
  const inputRef = useRef(null);

  // Cargar productos del sistema
  const cargarProductos = async () => {
    try {
      const res = await api.get('/productos/');
      setProductos(res.data);
    } catch {
      setMensaje({ type: 'error', text: 'Error al cargar productos' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarProductos();
  }, []);

  useEffect(() => {
    if (escaneando && inputRef.current) {
      inputRef.current.focus();
    }
  }, [escaneando]);

  // Manejar escaneo
  const handleEscaneo = async (e) => {
    if (e.key === 'Enter') {
      const codigo = codigoEscaneado.trim();
      if (codigo) {
        const producto = productos.find(p => p.codigo_barras === codigo);
        if (producto) {
          const existente = productosEscaneados.find(p => p.id === producto.id);
          
          if (existente) {
            setProductosEscaneados(prev =>
              prev.map(p =>
                p.id === producto.id
                  ? { ...p, cantidad: p.cantidad + 1 }
                  : p
              )
            );
            setMensaje({ type: 'success', text: `✅ ${producto.nombre} +1 (Total: ${existente.cantidad + 1})` });
          } else {
            setProductosEscaneados(prev => [
              ...prev,
              {
                id: producto.id,
                nombre: producto.nombre,
                codigo_barras: producto.codigo_barras,
                stockSistema: producto.stock,
                cantidad: 1
              }
            ]);
            setMensaje({ type: 'success', text: `✅ ${producto.nombre} agregado al conteo` });
          }
          setTimeout(() => setMensaje(null), 1000);
        } else {
          setMensaje({ type: 'error', text: `❌ Producto no encontrado: ${codigo}` });
          setTimeout(() => setMensaje(null), 1500);
        }
        setCodigoEscaneado('');
      }
    }
  };

  // Actualizar cantidad manualmente
  const actualizarCantidad = (id, nuevaCantidad) => {
    if (nuevaCantidad >= 0) {
      setProductosEscaneados(prev =>
        prev.map(p =>
          p.id === id ? { ...p, cantidad: nuevaCantidad } : p
        )
      );
    }
  };

  // Eliminar producto de la lista
  const eliminarProducto = (id) => {
    setProductosEscaneados(prev => prev.filter(p => p.id !== id));
    setMensaje({ type: 'info', text: 'Producto removido del conteo' });
    setTimeout(() => setMensaje(null), 1000);
  };

  // Reiniciar conteo
  const reiniciarConteo = () => {
    if (productosEscaneados.length > 0) {
      if (confirm('¿Reiniciar el conteo actual? Se perderán todos los datos escaneados.')) {
        setProductosEscaneados([]);
        setMensaje({ type: 'info', text: 'Conteo reiniciado' });
        setTimeout(() => setMensaje(null), 1000);
      }
    }
  };

  // Comparar (según modo seleccionado)
  const compararConSistema = () => {
    let comparacion = [];
    
    if (modoComparacion === 'escaneados') {
      // Solo productos escaneados
      comparacion = productosEscaneados.map(escaneado => {
        const productoOriginal = productos.find(p => p.id === escaneado.id);
        const diferencia = escaneado.cantidad - productoOriginal.stock;
        return {
          ...escaneado,
          stockSistema: productoOriginal.stock,
          diferencia: diferencia,
          estado: diferencia === 0 ? 'correcto' : diferencia > 0 ? 'sobra' : 'falta'
        };
      });
    } else {
      // TODOS los productos de la tienda
      comparacion = productos.map(producto => {
        const escaneado = productosEscaneados.find(p => p.id === producto.id);
        const cantidadContada = escaneado ? escaneado.cantidad : 0;
        const diferencia = cantidadContada - producto.stock;
        return {
          id: producto.id,
          nombre: producto.nombre,
          codigo_barras: producto.codigo_barras,
          stockSistema: producto.stock,
          cantidad: cantidadContada,
          diferencia: diferencia,
          estado: diferencia === 0 ? 'correcto' : diferencia > 0 ? 'sobra' : 'falta',
          fueEscaneado: !!escaneado
        };
      });
    }
    
    setResultadoComparacion(comparacion);
    setOpenComparacion(true);
  };

  // Aplicar ajustes
  const aplicarAjustes = async () => {
    for (const item of resultadoComparacion) {
      if (item.diferencia !== 0) {
        const nuevoStock = item.cantidad;
        await api.patch(`/productos/${item.id}/`, { stock: nuevoStock });
      }
    }
    alert('✅ Inventario actualizado correctamente');
    setOpenComparacion(false);
    setProductosEscaneados([]);
    cargarProductos();
  };

  // Imprimir reporte
  const imprimirReporte = () => {
    const ventana = window.open('');
    ventana.document.write(`
      <html>
        <head>
          <title>Reporte de Inventario Diario</title>
          <style>
            body { font-family: Arial; margin: 20px; }
            table { width: 100%; border-collapse: collapse; }
            th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
            th { background-color: #6c63ff; color: white; }
            .sobra { color: orange; }
            .falta { color: red; }
            .correcto { color: green; }
            .no-escaneado { background-color: #fff3e0; }
            @media print { body { margin: 0; } }
          </style>
        </head>
        <body>
          <h2>Reporte de Conteo Físico</h2>
          <p>Fecha: ${new Date().toLocaleString()}</p>
          <p>Modo: ${modoComparacion === 'escaneados' ? 'Solo productos escaneados' : 'Todos los productos'}</p>
          <table>
            <thead>
              <tr><th>Producto</th><th>Stock Sistema</th><th>Stock Contado</th><th>Diferencia</th><th>Estado</th></tr>
            </thead>
            <tbody>
              ${resultadoComparacion.map(r => `
                <tr>
                  <td>${r.nombre} ${!r.fueEscaneado && modoComparacion === 'todos' ? '(No escaneado)' : ''}</td>
                  <td>${r.stockSistema}</td>
                  <td>${r.cantidad}</td>
                  <td>${r.diferencia > 0 ? '+' : ''}${r.diferencia}</td>
                  <td class="${r.estado}">${r.estado === 'correcto' ? '✓ Correcto' : r.estado === 'sobra' ? '⚠️ Sobrante' : '❌ Faltante'}</td>
                </tr>
              `).join('')}
            </tbody>
          </table>
          <script>window.onload = () => window.print();</script>
        </body>
      </html>
    `);
    ventana.document.close();
  };

  const totalContado = productosEscaneados.reduce((sum, p) => sum + p.cantidad, 0);
  const totalSistema = productos.reduce((sum, p) => sum + p.stock, 0);
  const diferenciaTotal = totalContado - totalSistema;

  if (loading) {
    return <Alert severity="info">Cargando inventario...</Alert>;
  }

  return (
    <>
      {mensaje && (
        <Alert severity={mensaje.type} sx={{ mb: 3 }} onClose={() => setMensaje(null)}>
          {mensaje.text}
        </Alert>
      )}

      <Grid container spacing={3}>
        {/* Panel de escaneo */}
        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardHeader 
              title="📷 Escanear Productos" 
              subheader="Conecta un lector USB y escanea códigos de barras"
            />
            <Divider />
            <CardContent>
              {escaneando ? (
                <Box>
                  <TextField
                    fullWidth
                    inputRef={inputRef}
                    label="Escanea el código de barras"
                    value={codigoEscaneado}
                    onChange={(e) => setCodigoEscaneado(e.target.value)}
                    onKeyPress={handleEscaneo}
                    placeholder="Acerca el código al escáner"
                    autoFocus
                    helperText="Presiona Enter después de cada escaneo"
                  />
                  <Button 
                    variant="outlined" 
                    onClick={() => setEscaneando(false)} 
                    sx={{ mt: 2 }}
                    fullWidth
                  >
                    Detener escaneo
                  </Button>
                </Box>
              ) : (
                <Button 
                  variant="contained" 
                  onClick={() => setEscaneando(true)} 
                  startIcon={<QrCodeScanner />}
                  fullWidth
                  size="large"
                >
                  Iniciar escaneo de productos
                </Button>
              )}
              
              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  💡 <strong>Instrucciones:</strong>
                  <br />
                  1. Conecta un lector USB de códigos de barras
                  <br />
                  2. Presiona "Iniciar escaneo"
                  <br />
                  3. Escanea cada producto físico
                  <br />
                  4. Al finalizar, elige modo de comparación y presiona "Comparar"
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        {/* Lista de productos escaneados */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardHeader 
              title="📋 Productos Contados" 
              subheader={`Total: ${totalContado} unidades | Diferencia: ${diferenciaTotal > 0 ? '+' : ''}${diferenciaTotal}`}
              action={
                <Box>
                  <Button 
                    startIcon={<Refresh />} 
                    onClick={reiniciarConteo} 
                    size="small" 
                    color="warning"
                    disabled={productosEscaneados.length === 0}
                  >
                    Reiniciar
                  </Button>
                </Box>
              }
            />
            <Divider />
            <CardContent>
              {productosEscaneados.length === 0 ? (
                <Alert severity="info">No hay productos escaneados aún. Comienza el escaneo.</Alert>
              ) : (
                <Table size="small">
                  <TableHead>
                    <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                      <TableCell>Producto</TableCell>
                      <TableCell align="center">Código</TableCell>
                      <TableCell align="center">Stock Sistema</TableCell>
                      <TableCell align="center">Cantidad Contada</TableCell>
                      <TableCell align="center"></TableCell>
                    </TableRow>
                  </TableHead>
                  <TableBody>
                    {productosEscaneados.map((item) => (
                      <TableRow key={item.id} hover>
                        <TableCell>{item.nombre}</TableCell>
                        <TableCell align="center">
                          <Typography variant="caption" fontFamily="monospace">
                            {item.codigo_barras || 'N/A'}
                          </Typography>
                        </TableCell>
                        <TableCell align="center">{item.stockSistema}</TableCell>
                        <TableCell align="center">
                          <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1 }}>
                            <IconButton size="small" onClick={() => actualizarCantidad(item.id, item.cantidad - 1)}>
                              <Remove fontSize="small" />
                            </IconButton>
                            <TextField
                              size="small"
                              value={item.cantidad}
                              onChange={(e) => actualizarCantidad(item.id, parseInt(e.target.value) || 0)}
                              sx={{ width: 70, textAlign: 'center' }}
                              inputProps={{ style: { textAlign: 'center' }, min: 0 }}
                            />
                            <IconButton size="small" onClick={() => actualizarCantidad(item.id, item.cantidad + 1)}>
                              <Add fontSize="small" />
                            </IconButton>
                          </Box>
                        </TableCell>
                        <TableCell align="center">
                          <IconButton size="small" color="error" onClick={() => eliminarProducto(item.id)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              
              {/* Selector de modo de comparación */}
              {productosEscaneados.length > 0 && (
                <Box sx={{ mt: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
                  <ToggleButtonGroup
                    value={modoComparacion}
                    exclusive
                    onChange={(e, nuevoModo) => nuevoModo && setModoComparacion(nuevoModo)}
                    size="small"
                  >
                    <ToggleButton value="escaneados">
                      <CompareArrows sx={{ mr: 1 }} /> Solo escaneados
                    </ToggleButton>
                    <ToggleButton value="todos">
                      <Inventory sx={{ mr: 1 }} /> Toda la tienda
                    </ToggleButton>
                  </ToggleButtonGroup>
                  
                  <Button 
                    variant="contained" 
                    color="primary" 
                    onClick={compararConSistema}
                    startIcon={<CompareArrows />}
                  >
                    Comparar
                  </Button>
                </Box>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Dialog de comparación */}
      <Dialog open={openComparacion} onClose={() => setOpenComparacion(false)} maxWidth="lg" fullWidth>
        <DialogTitle>
          Comparación: Conteo Físico vs Sistema
          <Typography variant="caption" display="block" color="text.secondary">
            Modo: {modoComparacion === 'escaneados' ? 'Solo productos escaneados' : 'Todos los productos de la tienda'}
          </Typography>
          <IconButton sx={{ position: 'absolute', right: 8, top: 8 }} onClick={() => setOpenComparacion(false)}>
            <Delete />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Table size="small">
            <TableHead>
              <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                <TableCell>Producto</TableCell>
                <TableCell align="center">Stock Sistema</TableCell>
                <TableCell align="center">Stock Contado</TableCell>
                <TableCell align="center">Diferencia</TableCell>
                <TableCell align="center">Estado</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {resultadoComparacion.map((item) => (
                <TableRow 
                  key={item.id} 
                  hover
                  sx={{ 
                    bgcolor: !item.fueEscaneado && modoComparacion === 'todos' ? '#fff8e1' : 'inherit'
                  }}
                >
                  <TableCell>
                    {item.nombre}
                    {!item.fueEscaneado && modoComparacion === 'todos' && (
                      <Chip label="No escaneado" size="small" color="warning" variant="outlined" sx={{ ml: 1 }} />
                    )}
                  </TableCell>
                  <TableCell align="center">{item.stockSistema}</TableCell>
                  <TableCell align="center">
                    <Typography fontWeight={item.diferencia !== 0 ? 600 : 'normal'}>
                      {item.cantidad}
                    </Typography>
                  </TableCell>
                  <TableCell align="center">
                    <Chip 
                      label={item.diferencia > 0 ? `+${item.diferencia}` : item.diferencia}
                      color={item.diferencia === 0 ? 'success' : item.diferencia > 0 ? 'warning' : 'error'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5 }}>
                      {item.estado === 'correcto' && <CheckCircle sx={{ color: '#4caf50', fontSize: 18 }} />}
                      {item.estado === 'sobra' && <Warning sx={{ color: '#ff9800', fontSize: 18 }} />}
                      {item.estado === 'falta' && <ErrorIcon sx={{ color: '#f44336', fontSize: 18 }} />}
                      <Typography variant="body2" color={
                        item.estado === 'correcto' ? 'success.main' : 
                        item.estado === 'sobra' ? 'warning.main' : 'error.main'
                      }>
                        {item.estado === 'correcto' ? 'Correcto' : 
                         item.estado === 'sobra' ? 'Sobrante' : 'Faltante'}
                      </Typography>
                    </Box>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          
          {/* Resumen de totales */}
          <Box sx={{ mt: 3, p: 2, bgcolor: '#f5f5f5', borderRadius: 2 }}>
            <Grid container spacing={2}>
              <Grid item xs={4}>
                <Typography variant="body2" color="text.secondary">Total Stock Sistema</Typography>
                <Typography variant="h6">{resultadoComparacion.reduce((sum, i) => sum + i.stockSistema, 0)}</Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="body2" color="text.secondary">Total Stock Contado</Typography>
                <Typography variant="h6">{resultadoComparacion.reduce((sum, i) => sum + i.cantidad, 0)}</Typography>
              </Grid>
              <Grid item xs={4}>
                <Typography variant="body2" color="text.secondary">Diferencia Total</Typography>
                <Typography variant="h6" color={resultadoComparacion.reduce((sum, i) => sum + i.diferencia, 0) !== 0 ? 'warning.main' : 'success.main'}>
                  {resultadoComparacion.reduce((sum, i) => sum + i.diferencia, 0) > 0 ? '+' : ''}
                  {resultadoComparacion.reduce((sum, i) => sum + i.diferencia, 0)}
                </Typography>
              </Grid>
            </Grid>
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={imprimirReporte} startIcon={<Print />}>Imprimir Reporte</Button>
          <Button variant="contained" color="success" onClick={aplicarAjustes}>
            Aplicar Ajustes al Inventario
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default InventarioDiario;