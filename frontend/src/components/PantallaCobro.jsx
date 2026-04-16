import { useState } from 'react';
import { 
  Grid, Card, CardHeader, CardContent, Table, TableHead, 
  TableRow, TableCell, TableBody, Button, Typography, Alert, 
  Box, IconButton, Divider, TextField, Dialog, DialogTitle, 
  DialogContent, DialogActions, InputAdornment, Chip, 
  FormControlLabel, Switch, CircularProgress, useMediaQuery, 
  useTheme, Paper
} from '@mui/material';
import { Delete, ShoppingCart, Add, Scale, Cancel } from '@mui/icons-material';
import api from '../api';

const PantallaCobro = () => {
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
  const [carrito, setCarrito] = useState([]);
  const [total, setTotal] = useState(0);
  const [codigoManual, setCodigoManual] = useState('');
  const [openGranel, setOpenGranel] = useState(false);
  const [productoGranel, setProductoGranel] = useState(null);
  const [cantidadGranel, setCantidadGranel] = useState(0);
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState(null);
  const [modoGranel, setModoGranel] = useState(false);
  const [loading, setLoading] = useState(false);
  const [sugerencias, setSugerencias] = useState([]);

  // Buscar sugerencias mientras escribe (para autocompletado)
  const buscarSugerencias = async (texto) => {
    if (!texto || texto.length < 2) {
      setSugerencias([]);
      return;
    }
    
    try {
      const res = await api.get(`/productos/?search=${encodeURIComponent(texto)}`);
      setSugerencias(res.data.slice(0, 5)); // Solo 5 sugerencias
    } catch (error) {
      console.error("Error al buscar sugerencias:", error);
      setSugerencias([]);
    }
  };

  // Buscar producto por código, nombre o ID (búsqueda EXACTA)
  const buscarProducto = async (termino) => {
    setError('');
    setLoading(true);
    
    if (!termino || !termino.trim()) {
      setError('❌ Ingresa un código de barras, nombre o ID válido');
      setLoading(false);
      return null;
    }
    
    const terminoLimpio = termino.trim();
    
    try {
      // ESTRATEGIA 1: Buscar por ID (si es número)
      if (/^\d+$/.test(terminoLimpio)) {
        try {
          const res = await api.get(`/productos/${terminoLimpio}/`);
          if (res.data && res.data.id) {
            const producto = res.data;
            
            // Validaciones
            if (!producto.activo) {
              setError(`❌ Producto "${producto.nombre}" está SUSPENDIDO`);
              setLoading(false);
              return null;
            }
            if (producto.stock <= 0) {
              setError(`❌ Producto "${producto.nombre}" sin STOCK disponible`);
              setLoading(false);
              return null;
            }
            
            setLoading(false);
            return producto;
          }
        } catch (errorId) {
          // No encontrado por ID, continuar con otras estrategias
          console.log("No encontrado por ID:", errorId.message);
        }
      }
      
      // ESTRATEGIA 2: Buscar por código de barras EXACTO
      let res = await api.get(`/productos/?codigo_barras=${encodeURIComponent(terminoLimpio)}`);
      
      // Verificar coincidencia exacta en código de barras
      let producto = res.data.find(p => p.codigo_barras === terminoLimpio);
      
      // ESTRATEGIA 3: Si no se encontró, buscar por nombre EXACTO
      if (!producto) {
        res = await api.get(`/productos/?nombre=${encodeURIComponent(terminoLimpio)}`);
        producto = res.data.find(p => p.nombre.toLowerCase() === terminoLimpio.toLowerCase());
      }
      
      // VALIDACIÓN FINAL: ¿Existe el producto?
      if (!producto) {
        setError(`❌ Producto NO encontrado. "${terminoLimpio}" no coincide exactamente con ningún código, nombre o ID.`);
        setLoading(false);
        return null;
      }
      
      // Validaciones de estado
      if (!producto.activo) {
        setError(`❌ Producto "${producto.nombre}" está SUSPENDIDO. No se puede vender.`);
        setLoading(false);
        return null;
      }
      
      if (producto.stock <= 0) {
        setError(`❌ Producto "${producto.nombre}" sin STOCK disponible.`);
        setLoading(false);
        return null;
      }
      
      setLoading(false);
      return producto;
      
    } catch (error) {
      console.error("Error de conexión:", error);
      setError('❌ Error de conexión con el servidor');
      setLoading(false);
      return null;
    }
  };

  // Agregar producto normal (por unidad)
  const agregarProductoNormal = async () => {
    // Validar que no esté vacío
    if (!codigoManual || !codigoManual.trim()) {
      setError('❌ Escanea o escribe un código, nombre o ID primero');
      return;
    }
    
    const producto = await buscarProducto(codigoManual);
    if (!producto) return; // Si no existe, no continúa

    // Calcular cantidad actual en carrito
    const existe = carrito.find(item => item.id === producto.id);
    const cantidadActual = existe ? existe.cantidad : 0;
    const nuevaCantidad = cantidadActual + 1;
    
    // VALIDACIÓN: ¿Hay stock suficiente?
    if (nuevaCantidad > producto.stock) {
      setError(`❌ Stock insuficiente. Solo quedan ${producto.stock} ${producto.es_granel ? 'kg' : 'unidades'} de "${producto.nombre}"`);
      return;
    }
    
    // Determinar precio (normal o mayoreo)
    let precioUnitario = parseFloat(producto.precio);
    let esMayoreo = false;
    
    if (producto.precio_mayoreo && nuevaCantidad >= producto.cantidad_mayoreo) {
      precioUnitario = parseFloat(producto.precio_mayoreo);
      esMayoreo = true;
    } else if (existe && existe.precioUnitario === parseFloat(producto.precio_mayoreo) && nuevaCantidad < producto.cantidad_mayoreo) {
      precioUnitario = parseFloat(producto.precio);
      esMayoreo = false;
    }
    
    const subtotal = precioUnitario * nuevaCantidad;
    
    // Agregar o actualizar en carrito
    let nuevoCarrito;
    if (existe) {
      nuevoCarrito = carrito.map(item =>
        item.id === producto.id ? { 
          ...item, 
          cantidad: nuevaCantidad, 
          precioUnitario,
          esMayoreo,
          subtotal
        } : item
      );
    } else {
      nuevoCarrito = [...carrito, { 
        ...producto, 
        cantidad: 1, 
        precioUnitario,
        subtotal,
        esGranel: false,
        esMayoreo
      }];
    }
    
    setCarrito(nuevoCarrito);
    const nuevoTotal = nuevoCarrito.reduce((sum, item) => sum + (item.precioUnitario * item.cantidad), 0);
    setTotal(nuevoTotal);
    setCodigoManual('');
    setSugerencias([]);
    setError('');
    setMensaje({ type: 'success', text: `✅ ${producto.nombre} agregado al carrito` });
    setTimeout(() => setMensaje(null), 2000);
  };

  // Abrir modal para venta a granel
  const abrirGranel = async () => {
    if (!codigoManual || !codigoManual.trim()) {
      setError('❌ Escanea o escribe un código, nombre o ID primero');
      return;
    }
    
    const producto = await buscarProducto(codigoManual);
    if (!producto) return;
    
    setProductoGranel(producto);
    setCantidadGranel(0);
    setOpenGranel(true);
    setError('');
  };

  // Agregar producto a granel (por peso)
  const agregarGranel = () => {
    if (cantidadGranel <= 0) {
      setError('❌ Ingresa una cantidad válida (mayor a 0)');
      return;
    }
    
    if (cantidadGranel > productoGranel.stock) {
      setError(`❌ Stock insuficiente. Solo quedan ${productoGranel.stock} ${productoGranel.es_granel ? 'kg' : 'unidades'} de "${productoGranel.nombre}"`);
      return;
    }
    
    let precioUnitario = parseFloat(productoGranel.precio);
    let esMayoreo = false;
    
    if (productoGranel.precio_mayoreo && cantidadGranel >= productoGranel.cantidad_mayoreo) {
      precioUnitario = parseFloat(productoGranel.precio_mayoreo);
      esMayoreo = true;
    }
    
    const subtotal = precioUnitario * cantidadGranel;
    
    // Si ya existe item del mismo producto, sumar cantidades
    const existeIndex = carrito.findIndex(i => i.id === productoGranel.id && i.esGranel);
    let nuevoCarrito = [...carrito];
    if (existeIndex !== -1) {
      const existe = nuevoCarrito[existeIndex];
      const nuevaCantidad = parseFloat(existe.cantidad) + parseFloat(cantidadGranel);
      if (nuevaCantidad > productoGranel.stock) {
        setError(`❌ Stock insuficiente. Solo quedan ${productoGranel.stock} ${productoGranel.es_granel ? 'kg' : 'unidades'} de "${productoGranel.nombre}"`);
        return;
      }
      const nuevoSubtotal = precioUnitario * nuevaCantidad;
      nuevoCarrito[existeIndex] = { ...existe, cantidad: nuevaCantidad, precioUnitario, subtotal: nuevoSubtotal, esMayoreo };
    } else {
      const nuevoItem = {
        ...productoGranel,
        cantidad: cantidadGranel,
        precioUnitario,
        subtotal,
        esGranel: true,
        esMayoreo,
        unidad: productoGranel.es_granel ? 'kg' : 'uds'
      };
      nuevoCarrito.push(nuevoItem);
    }

    const nuevoTotal = nuevoCarrito.reduce((sum, item) => sum + (parseFloat(item.precioUnitario) * parseFloat(item.cantidad)), 0);
    setCarrito(nuevoCarrito);
    setTotal(nuevoTotal);
    setOpenGranel(false);
    setProductoGranel(null);
    setCodigoManual('');
    setSugerencias([]);
    setError('');
    setMensaje({ type: 'success', text: `✅ ${productoGranel.nombre} agregado al carrito` });
    setTimeout(() => setMensaje(null), 2000);
  };

  // Eliminar del carrito
  const eliminarDelCarrito = (index) => {
    const nuevoCarrito = carrito.filter((_, i) => i !== index);
    setCarrito(nuevoCarrito);
    const nuevoTotal = nuevoCarrito.reduce((sum, item) => sum + (parseFloat(item.precioUnitario) * parseFloat(item.cantidad)), 0);
    setTotal(nuevoTotal);
  };

  // Finalizar venta
  const finalizarVenta = async () => {
    if (carrito.length === 0) {
      setError('❌ Carrito vacío. Agrega productos para finalizar la venta.');
      return;
    }
    
    // Validación final de stock
    for (const item of carrito) {
      if (item.cantidad > item.stock) {
        setError(`❌ Stock insuficiente para "${item.nombre}". Stock actual: ${item.stock}`);
        return;
      }
    }
    
    if (!confirm(`¿Finalizar venta por $${total.toFixed(2)}?`)) return;

    const ventaData = {
      total: total,
      detalles: carrito.map(item => ({
        producto: item.id,
        cantidad: item.cantidad,
      }))
    };

    try {
      setLoading(true);
      await api.post('/ventas/', ventaData);
      setMensaje({ type: 'success', text: `✅ Venta finalizada: $${total.toFixed(2)}` });
      setCarrito([]);
      setTotal(0);
      setError('');
      setTimeout(() => setMensaje(null), 3000);
    } catch (error) {
      console.error("Error al guardar venta:", error);
      setError('❌ Error al guardar la venta');
    } finally {
      setLoading(false);
    }
  };

  return (
    <Box sx={{ pb: isMobile ? 8 : 0 }}>
      <Grid container spacing={isMobile ? 2 : 3}>
        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardHeader 
              title="Agregar producto" 
              avatar={<ShoppingCart color="primary" />}
              action={
                <FormControlLabel
                  control={
                    <Switch
                      checked={modoGranel}
                      onChange={(e) => setModoGranel(e.target.checked)}
                      color="secondary"
                      size={isMobile ? "small" : "medium"}
                    />
                  }
                  label={<Typography variant={isMobile ? "caption" : "body2"}>Granel</Typography>}
                />
              }
            />
            <Divider />
            <CardContent>
              {error && (
                <Alert severity="error" sx={{ mb: 2 }} onClose={() => setError('')}>
                  {error}
                </Alert>
              )}
              {mensaje && (
                <Alert severity={mensaje.type} sx={{ mb: 2 }} onClose={() => setMensaje(null)}>
                  {mensaje.text}
                </Alert>
              )}
              
              <Box sx={{ display: 'flex', gap: 1, mb: 2, flexDirection: isMobile ? 'column' : 'row' }}>
                <TextField
                  fullWidth
                  size="small"
                  label="Código, nombre o ID del producto"
                  value={codigoManual}
                  onChange={(e) => {
                    setCodigoManual(e.target.value);
                    buscarSugerencias(e.target.value);
                  }}
                  onKeyPress={(e) => e.key === 'Enter' && (modoGranel ? abrirGranel() : agregarProductoNormal())}
                  placeholder="Ej: COCA001, Coca Cola, 123"
                  autoFocus
                  disabled={loading}
                  helperText="Ingresa código exacto, nombre exacto o ID"
                  list="productos-sugerencias"
                />
                <datalist id="productos-sugerencias">
                  {sugerencias.map((prod) => (
                    <option key={prod.id} value={prod.codigo_barras || prod.nombre}>
                      {prod.nombre} ({prod.codigo_barras})
                    </option>
                  ))}
                </datalist>
                {modoGranel ? (
                  <Button 
                    variant="contained" 
                    onClick={abrirGranel} 
                    startIcon={<Scale />} 
                    color="secondary"
                    disabled={loading}
                    fullWidth={isMobile}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Granel'}
                  </Button>
                ) : (
                  <Button 
                    variant="contained" 
                    onClick={agregarProductoNormal} 
                    startIcon={<Add />}
                    disabled={loading}
                    fullWidth={isMobile}
                  >
                    {loading ? <CircularProgress size={24} /> : 'Agregar'}
                  </Button>
                )}
              </Box>

              <Alert severity="info" sx={{ mt: 2 }}>
                <Typography variant="body2">
                  💡 <strong>Validaciones activas:</strong>
                  <br />
                  ✓ Busca por código de barras EXACTO
                  <br />
                  ✓ Busca por nombre del producto EXACTO
                  <br />
                  ✓ Busca por ID numérico EXACTO
                  <br />
                  ✓ Verifica que el producto exista en la base de datos
                  <br />
                  ✓ Valida que el producto esté activo
                  <br />
                  ✓ Comprueba stock disponible antes de agregar
                  <br />
                  ✓ Precio por mayor se aplica automáticamente
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardHeader title="Carrito" avatar={<ShoppingCart color="success" />} />
            <Divider />
            <CardContent>
              {carrito.length === 0 ? (
                <Alert severity="info">No hay productos en el carrito</Alert>
              ) : (
                <>
                  {!isMobile ? (
                    <Table size="small">
                      <TableHead>
                        <TableRow sx={{ bgcolor: '#f5f5f5' }}>
                          <TableCell>Producto</TableCell>
                          <TableCell align="right">Precio</TableCell>
                          <TableCell align="center">Cantidad</TableCell>
                          <TableCell align="right">Subtotal</TableCell>
                          <TableCell align="center"></TableCell>
                        </TableRow>
                      </TableHead>
                      <TableBody>
                        {carrito.map((item, idx) => (
                          <TableRow key={idx} hover>
                            <TableCell>
                              {item.nombre}
                              <Box sx={{ display: 'flex', gap: 0.5, mt: 0.5 }}>
                                {item.esGranel && <Chip label="Granel" size="small" color="secondary" variant="outlined" />}
                                {item.esMayoreo && <Chip label="Precio Mayor" size="small" color="warning" variant="outlined" />}
                              </Box>
                            </TableCell>
                            <TableCell align="right">${typeof item.precioUnitario === 'number' ? item.precioUnitario.toFixed(2) : item.precioUnitario}</TableCell>
                            <TableCell align="center">
                              {item.esGranel ? `${item.cantidad} ${item.unidad || 'kg'}` : item.cantidad}
                            </TableCell>
                            <TableCell align="right">${typeof item.subtotal === 'number' ? item.subtotal.toFixed(2) : item.subtotal}</TableCell>
                            <TableCell align="center">
                              <IconButton size="small" color="error" onClick={() => eliminarDelCarrito(idx)}>
                                <Delete fontSize="small" />
                              </IconButton>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  ) : (
                    <Box sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                      {carrito.map((item, idx) => (
                        <Paper key={idx} sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Box>
                            <Typography variant="body2" fontWeight={600}>{item.nombre}</Typography>
                            <Typography variant="caption" color="text.secondary">
                              ${typeof item.precioUnitario === 'number' ? item.precioUnitario.toFixed(2) : item.precioUnitario} x {item.esGranel ? `${item.cantidad} ${item.unidad || 'kg'}` : item.cantidad}
                              {item.esGranel && <Chip label="Granel" size="small" color="secondary" sx={{ ml: 1 }} />}
                            </Typography>
                            <Typography variant="body2" fontWeight={600}>
                              Subtotal: ${typeof item.subtotal === 'number' ? item.subtotal.toFixed(2) : item.subtotal}
                            </Typography>
                          </Box>
                          <IconButton size="small" color="error" onClick={() => eliminarDelCarrito(idx)}>
                            <Delete fontSize="small" />
                          </IconButton>
                        </Paper>
                      ))}
                    </Box>
                  )}
                  
                  <Box sx={{ mt: 3, textAlign: 'right' }}>
                    <Typography variant="h5" sx={{ fontWeight: 600 }}>Total: ${typeof total === 'number' ? total.toFixed(2) : total}</Typography>
                    <Button 
                      variant="contained" 
                      color="success" 
                      onClick={finalizarVenta} 
                      sx={{ mt: 2, px: isMobile ? 3 : 4, py: isMobile ? 1 : 1.5 }}
                      size={isMobile ? "medium" : "large"}
                      fullWidth={isMobile}
                      disabled={loading}
                    >
                      {loading ? <CircularProgress size={24} /> : 'Finalizar Venta'}
                    </Button>
                  </Box>
                </>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Modal para venta a granel */}
      <Dialog open={openGranel} onClose={() => setOpenGranel(false)} maxWidth="xs" fullWidth>
        <DialogTitle>
          Venta a Granel
          <IconButton sx={{ position: 'absolute', right: 8, top: 8 }} onClick={() => setOpenGranel(false)}>
            <Cancel />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2 }}>
            <Typography variant="body1" gutterBottom>
              Producto: <strong>{productoGranel?.nombre}</strong>
            </Typography>
            <Typography variant="body2" color="text.secondary" gutterBottom>
              Precio por {productoGranel?.es_granel ? 'kg' : 'unidad'}: <strong>${productoGranel?.precio}</strong>
              {productoGranel?.precio_mayoreo && (
                <>
                  <br />
                  Precio por mayor ({productoGranel?.cantidad_mayoreo}+ {productoGranel?.es_granel ? 'kg' : 'uds'}): <strong>${productoGranel?.precio_mayoreo}</strong>
                </>
              )}
              <br />
              Stock disponible: <strong>{productoGranel?.stock} {productoGranel?.es_granel ? 'kg' : 'uds'}</strong>
            </Typography>
            <TextField
              fullWidth
              type="number"
              label={`Cantidad (${productoGranel?.es_granel ? 'kg' : 'unidades'})`}
              value={cantidadGranel}
              onChange={(e) => setCantidadGranel(parseFloat(e.target.value) || 0)}
              InputProps={{
                endAdornment: <InputAdornment position="end">{productoGranel?.es_granel ? 'kg' : 'uds'}</InputAdornment>,
                inputProps: { step: productoGranel?.es_granel ? 0.1 : 1, min: 0 }
              }}
              sx={{ mt: 2 }}
              autoFocus
            />
            {cantidadGranel > 0 && (
              <Typography variant="body1" sx={{ mt: 2, textAlign: 'right' }}>
                Subtotal: <strong>${((productoGranel?.precio_mayoreo && cantidadGranel >= productoGranel?.cantidad_mayoreo ? parseFloat(productoGranel?.precio_mayoreo) : parseFloat(productoGranel?.precio)) * cantidadGranel || 0).toFixed(2)}</strong>
              </Typography>
            )}
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenGranel(false)}>Cancelar</Button>
          <Button variant="contained" onClick={agregarGranel} color="primary">
            Agregar al carrito
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
};

export default PantallaCobro;