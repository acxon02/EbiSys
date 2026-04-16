import { useState, useEffect, useCallback, useRef } from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  Button,
  Alert,
  Box,
  Divider,
  TextField,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip,
  Typography,
  Grid,
  Paper,
  IconButton
} from '@mui/material';
import { 
  Add, Remove, Refresh, QrCodeScanner, Close, 
  Inventory as InventoryIcon, LocalShipping 
} from '@mui/icons-material';
import api from '../api';

const Inventario = () => {
  const [productos, setProductos] = useState([]);
  const [mensaje, setMensaje] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [productoSelected, setProductoSelected] = useState(null);
  const [cantidadAjuste, setCantidadAjuste] = useState(0);
  const [loading, setLoading] = useState(true);
  
  // Estado para escaneo rápido
  const [openScanner, setOpenScanner] = useState(false);
  const [escaneando, setEscaneando] = useState(false);
  const [codigoEscaneado, setCodigoEscaneado] = useState('');
  const [productoEncontrado, setProductoEncontrado] = useState(null);
  const [cantidadAgregar, setCantidadAgregar] = useState(1);
  const inputRef = useRef(null);

  const cargarProductos = useCallback(async () => {
    try {
      const res = await api.get('/productos/');
      setProductos(res.data);
    } catch {
      setMensaje({ type: 'error', text: 'Error al cargar inventario' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  useEffect(() => {
    if (escaneando && inputRef.current) {
      inputRef.current.focus();
    }
  }, [escaneando]);

  // Buscar producto por código (BÚSQUEDA EXACTA CORREGIDA)
  const buscarProductoPorCodigo = async (codigo) => {
    if (!codigo || codigo.trim() === '') {
      setMensaje({ type: 'error', text: 'Ingresa un código válido' });
      setTimeout(() => setMensaje(null), 2000);
      return null;
    }
    
    const codigoLimpio = codigo.toString().trim();
    console.log('🔍 Buscando producto con código EXACTO:', codigoLimpio);
    
    try {
      // Búsqueda exacta por código de barras
      const res = await api.get(`/productos/?codigo_barras=${encodeURIComponent(codigoLimpio)}`);
      
      console.log('📦 Respuesta del servidor:', res.data);
      console.log('📦 Cantidad de productos encontrados:', res.data.length);
      
      if (res.data.length === 0) {
        setMensaje({ type: 'error', text: `❌ Producto no encontrado: ${codigoLimpio}` });
        setTimeout(() => setMensaje(null), 2000);
        setProductoEncontrado(null);
        return null;
      }
      
      // Mostrar todos los productos encontrados para depuración
      res.data.forEach((p, idx) => {
        console.log(`  Producto ${idx + 1}: ID=${p.id}, Nombre=${p.nombre}, Código=${p.codigo_barras}`);
      });
      
      // Tomar el primer producto (debería ser único)
      const producto = res.data[0];
      
      // Verificar coincidencia exacta
      if (producto.codigo_barras !== codigoLimpio) {
        console.warn('⚠️ ADVERTENCIA: El código no coincide exactamente');
        console.warn(`   Código buscado: ${codigoLimpio}`);
        console.warn(`   Código encontrado: ${producto.codigo_barras}`);
      }
      
      setProductoEncontrado(producto);
      setCantidadAgregar(1);
      setMensaje({ type: 'success', text: `✅ Producto encontrado: ${producto.nombre} (Código: ${producto.codigo_barras})` });
      setTimeout(() => setMensaje(null), 3000);
      return producto;
      
    } catch (error) {
      console.error('❌ Error en la petición:', error);
      setMensaje({ type: 'error', text: 'Error al buscar producto' });
      setTimeout(() => setMensaje(null), 2000);
      return null;
    }
  };

  // Manejar escaneo (CORREGIDO)
  const handleEscaneo = async (e) => {
    if (e.key === 'Enter') {
      const codigo = codigoEscaneado.trim();
      console.log('📷 Código escaneado (RAW):', codigoEscaneado);
      console.log('📷 Código escaneado (LIMPIO):', codigo);
      
      if (codigo) {
        await buscarProductoPorCodigo(codigo);
        setCodigoEscaneado('');
      } else {
        setMensaje({ type: 'error', text: 'Código vacío' });
        setTimeout(() => setMensaje(null), 1500);
      }
    }
  };

  // Agregar stock al producto escaneado
  const agregarStockPorEscaneo = async () => {
    if (!productoEncontrado) {
      setMensaje({ type: 'error', text: 'No hay producto seleccionado' });
      setTimeout(() => setMensaje(null), 2000);
      return;
    }
    
    if (cantidadAgregar <= 0) {
      setMensaje({ type: 'error', text: 'La cantidad debe ser mayor a 0' });
      setTimeout(() => setMensaje(null), 2000);
      return;
    }
    
    const stockActual = parseFloat(productoEncontrado.stock) || 0;
    const cantidad = parseFloat(cantidadAgregar) || 0;
    const nuevoStock = stockActual + cantidad;
    
    console.log('📦 Actualizando stock:', {
      id: productoEncontrado.id,
      nombre: productoEncontrado.nombre,
      codigo_barras: productoEncontrado.codigo_barras,
      stockActual,
      cantidad,
      nuevoStock
    });
    
    try {
      const response = await api.patch(`/productos/${productoEncontrado.id}/`, { 
        stock: nuevoStock 
      });
      
      if (response.status === 200) {
        setMensaje({ 
          type: 'success', 
          text: `✅ Stock actualizado: ${productoEncontrado.nombre} +${cantidad} (Nuevo stock: ${nuevoStock})` 
        });
        
        await cargarProductos();
        setProductoEncontrado(null);
        setCantidadAgregar(1);
        setCodigoEscaneado('');
        setEscaneando(false);
        
        setTimeout(() => {
          setOpenScanner(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Error al actualizar stock:', error);
      setMensaje({ type: 'error', text: 'Error al actualizar stock. Verifica la conexión.' });
    }
    
    setTimeout(() => setMensaje(null), 3000);
  };

  const abrirAjusteStock = (producto) => {
    setProductoSelected(producto);
    setCantidadAjuste(0);
    setOpenDialog(true);
  };

  const ajustarStock = async (tipo) => {
    const actual = parseFloat(productoSelected.stock) || 0;
    const ajuste = parseFloat(cantidadAjuste) || 0;
    const nuevoStock = tipo === 'add' ? actual + ajuste : actual - ajuste;

    if (nuevoStock < 0) {
      setMensaje({ type: 'error', text: 'No puede quedar stock negativo' });
      setTimeout(() => setMensaje(null), 3000);
      return;
    }

    try {
      await api.patch(`/productos/${productoSelected.id}/`, { stock: parseFloat(nuevoStock) });
      setMensaje({ 
        type: 'success', 
        text: `Stock actualizado: ${productoSelected.stock} → ${nuevoStock}` 
      });
      setOpenDialog(false);
      await cargarProductos();
      setTimeout(() => setMensaje(null), 3000);
    } catch {
      setMensaje({ type: 'error', text: 'Error al ajustar stock' });
    }
  };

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

      {/* Botón de escaneo rápido */}
      <Box sx={{ mb: 3 }}>
        <Button
          variant="contained"
          size="large"
          startIcon={<LocalShipping />}
          onClick={() => setOpenScanner(true)}
          sx={{ bgcolor: '#4caf50', '&:hover': { bgcolor: '#45a049' } }}
        >
          📦 Recepción de Proveedor (Escaneo Rápido)
        </Button>
      </Box>

      <Card>
        <CardHeader 
          title="📦 Inventario" 
          subheader="Control de existencias"
          action={
            <Button startIcon={<Refresh />} onClick={cargarProductos} size="small">
              Actualizar
            </Button>
          }
        />
        <Divider />
        <CardContent>
          <Table>
            <TableHead>
              <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                <TableCell>Producto</TableCell>
                <TableCell align="right">Precio</TableCell>
                <TableCell align="center">Stock Actual</TableCell>
                <TableCell align="center">Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {productos.map((producto) => (
                <TableRow key={producto.id} hover>
                  <TableCell>{producto.nombre}</TableCell>
                  <TableCell align="right">${producto.precio}</TableCell>
                  <TableCell align="center">
                    <Chip 
                      label={producto.stock}
                      color={producto.stock === 0 ? 'error' : producto.stock < 10 ? 'warning' : 'success'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Chip 
                      label={producto.activo ? 'Activo' : 'Suspendido'}
                      color={producto.activo ? 'success' : 'error'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <Button
                      size="small"
                      variant="outlined"
                      onClick={() => abrirAjusteStock(producto)}
                      startIcon={<Add />}
                    >
                      Ajustar
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>

          {productos.length === 0 && (
            <Alert severity="info">No hay productos registrados</Alert>
          )}
        </CardContent>
      </Card>

      {/* Diálogo de ajuste de stock manual */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="xs" fullWidth>
        <DialogTitle>Ajustar Stock</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Typography variant="body2" gutterBottom>
              Producto: <strong>{productoSelected?.nombre}</strong>
            </Typography>
            <Typography variant="body2" gutterBottom>
              Stock actual: <strong>{productoSelected?.stock}</strong>
            </Typography>
            <TextField
              fullWidth
              type="number"
              label="Cantidad"
              value={cantidadAjuste}
              onChange={(e) => setCantidadAjuste(parseFloat(e.target.value) || 0)}
              sx={{ mt: 2 }}
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button 
            color="success" 
            onClick={() => ajustarStock('add')}
            startIcon={<Add />}
          >
            Agregar
          </Button>
          <Button 
            color="warning" 
            onClick={() => ajustarStock('remove')}
            startIcon={<Remove />}
          >
            Retirar
          </Button>
        </DialogActions>
      </Dialog>

      {/* Diálogo de escaneo rápido para proveedores */}
      <Dialog open={openScanner} onClose={() => setOpenScanner(false)} maxWidth="sm" fullWidth>
        <DialogTitle>
          📦 Recepción de Proveedor
          <IconButton
            sx={{ position: 'absolute', right: 8, top: 8 }}
            onClick={() => setOpenScanner(false)}
          >
            <Close />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Alert severity="info" sx={{ mb: 2 }}>
              <Typography variant="body2">
                <strong>Instrucciones:</strong>
                <br />
                1. Conecta el lector USB o usa la cámara
                <br />
                2. Escanea el código de barras del producto
                <br />
                3. Ingresa la cantidad recibida
                <br />
                4. Presiona "Agregar al inventario"
              </Typography>
            </Alert>

            {/* Modo escaneo */}
            <Paper sx={{ p: 2, bgcolor: '#f5f5f5', mb: 2 }}>
              <Typography variant="subtitle2" sx={{ mb: 1 }}>
                {escaneando ? '🔍 Modo Escaneo Activado' : '📷 Escanear producto'}
              </Typography>
              
              {escaneando ? (
                <Box>
                  <TextField
                    fullWidth
                    inputRef={inputRef}
                    label="Código de barras"
                    value={codigoEscaneado}
                    onChange={(e) => setCodigoEscaneado(e.target.value)}
                    onKeyPress={handleEscaneo}
                    placeholder="Escanea el código"
                    autoFocus
                    helperText="Presiona Enter después de escanear"
                  />
                  <Button 
                    variant="outlined" 
                    onClick={() => setEscaneando(false)} 
                    sx={{ mt: 1 }}
                    size="small"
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
                >
                  Iniciar escaneo
                </Button>
              )}
            </Paper>

            {/* Producto encontrado */}
            {productoEncontrado && (
              <Paper sx={{ p: 2, border: '2px solid #4caf50', bgcolor: '#f1f8e9' }}>
                <Typography variant="subtitle1" fontWeight={600}>
                  Producto encontrado:
                </Typography>
                <Grid container spacing={2} sx={{ mt: 1 }}>
                  <Grid item xs={12}>
                    <Typography><strong>Nombre:</strong> {productoEncontrado.nombre}</Typography>
                    <Typography><strong>Código:</strong> {productoEncontrado.codigo_barras || 'N/A'}</Typography>
                    <Typography><strong>Stock actual:</strong> {productoEncontrado.stock}</Typography>
                    <Typography><strong>Precio:</strong> ${productoEncontrado.precio}</Typography>
                  </Grid>
                  <Grid item xs={12}>
                    <TextField
                      fullWidth
                      type="number"
                      label="Cantidad a agregar"
                      value={cantidadAgregar}
                      onChange={(e) => setCantidadAgregar(parseFloat(e.target.value) || 0)}
                      slotProps={{ htmlInput: { min: 0, step: 0.1 } }}
                    />
                  </Grid>
                  <Grid item xs={12}>
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      onClick={agregarStockPorEscaneo}
                      startIcon={<Add />}
                    >
                      Agregar al inventario
                    </Button>
                  </Grid>
                </Grid>
              </Paper>
            )}

            {!productoEncontrado && !escaneando && (
              <Alert severity="warning">
                Escanea un producto para comenzar
              </Alert>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => {
            setOpenScanner(false);
            setProductoEncontrado(null);
            setEscaneando(false);
          }}>
            Cerrar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default Inventario;