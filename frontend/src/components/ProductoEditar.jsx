import { useState, useEffect, useCallback } from 'react';
import {
  Card,
  CardHeader,
  CardContent,
  TextField,
  Button,
  Grid,
  Alert,
  Box,
  Divider,
  Switch,
  FormControlLabel,
  Typography,
  Table,
  TableHead,
  TableRow,
  TableCell,
  TableBody,
  IconButton,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Chip
} from '@mui/material';
import { Edit, Cancel, Refresh, Save } from '@mui/icons-material';
import api from '../api';

const ProductoEditar = () => {
  const [productos, setProductos] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [mensaje, setMensaje] = useState(null);
  const [openDialog, setOpenDialog] = useState(false);
  const [loading, setLoading] = useState(true);
  const [formEdit, setFormEdit] = useState({
    nombre: '',
    codigo_barras: '',
    precio: '',
    stock: '',
    activo: true
  });

  // Usar useCallback para evitar recrear la función
  const cargarProductos = useCallback(async () => {
    try {
      const res = await api.get('/productos/');
      setProductos(res.data);
    } catch {
      setMensaje({ type: 'error', text: 'Error al cargar productos' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargarProductos();
  }, [cargarProductos]);

  const abrirEditar = (producto) => {
    setProductoSeleccionado(producto);
    setFormEdit({
      nombre: producto.nombre,
      codigo_barras: producto.codigo_barras || '',
      precio: producto.precio,
      stock: producto.stock,
      activo: producto.activo
    });
    setOpenDialog(true);
  };

  const guardarCambios = async () => {
    try {
      await api.patch(`/productos/${productoSeleccionado.id}/`, {
        ...formEdit,
        precio: parseFloat(formEdit.precio),
        stock: parseFloat(formEdit.stock)
      });
      setMensaje({ type: 'success', text: 'Producto actualizado' });
      setOpenDialog(false);
      await cargarProductos(); // Recargar después de guardar
      setTimeout(() => setMensaje(null), 3000);
    } catch {
      setMensaje({ type: 'error', text: 'Error al actualizar' });
    }
  };

  const toggleActivo = async (producto) => {
    try {
      await api.patch(`/productos/${producto.id}/`, {
        activo: !producto.activo
      });
      await cargarProductos();
      setMensaje({ 
        type: 'success', 
        text: `Producto ${!producto.activo ? 'activado' : 'suspendido'}` 
      });
      setTimeout(() => setMensaje(null), 3000);
    } catch {
      setMensaje({ type: 'error', text: 'Error al cambiar estado' });
    }
  };

  if (loading) {
    return <Alert severity="info">Cargando productos...</Alert>;
  }

  return (
    <>
      {mensaje && (
        <Alert severity={mensaje.type} sx={{ mb: 3 }} onClose={() => setMensaje(null)}>
          {mensaje.text}
        </Alert>
      )}

      <Card>
        <CardHeader 
          title="✏️ Editar Productos" 
          subheader="Administra los productos existentes"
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
                <TableCell>Nombre</TableCell>
                <TableCell>Código</TableCell>
                <TableCell align="right">Precio</TableCell>
                <TableCell align="center">Stock</TableCell>
                <TableCell align="center">Estado</TableCell>
                <TableCell align="center">Acciones</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {productos.map((producto) => (
                <TableRow key={producto.id} hover>
                  <TableCell>{producto.nombre}</TableCell>
                  <TableCell>
                    <Typography variant="caption" fontFamily="monospace">
                      {producto.codigo_barras || 'Sin código'}
                    </Typography>
                  </TableCell>
                  <TableCell align="right">${producto.precio}</TableCell>
                  <TableCell align="center">{producto.stock}</TableCell>
                  <TableCell align="center">
                    <Chip 
                      label={producto.activo ? 'Activo' : 'Suspendido'}
                      color={producto.activo ? 'success' : 'error'}
                      size="small"
                    />
                  </TableCell>
                  <TableCell align="center">
                    <IconButton 
                      color="primary" 
                      onClick={() => abrirEditar(producto)}
                      size="small"
                    >
                      <Edit />
                    </IconButton>
                    <IconButton 
                      color={producto.activo ? 'warning' : 'success'}
                      onClick={() => toggleActivo(producto)}
                      size="small"
                    >
                      {producto.activo ? <Cancel /> : <Refresh />}
                    </IconButton>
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

      {/* Diálogo de edición */}
      <Dialog open={openDialog} onClose={() => setOpenDialog(false)} maxWidth="sm" fullWidth>
        <DialogTitle>Editar Producto</DialogTitle>
        <DialogContent>
          <Box sx={{ pt: 2, display: 'flex', flexDirection: 'column', gap: 2 }}>
            <TextField
              fullWidth
              label="Nombre"
              value={formEdit.nombre}
              onChange={(e) => setFormEdit({ ...formEdit, nombre: e.target.value })}
            />
            <TextField
              fullWidth
              label="Código de barras"
              value={formEdit.codigo_barras}
              onChange={(e) => setFormEdit({ ...formEdit, codigo_barras: e.target.value })}
            />
            <TextField
              fullWidth
              label="Precio"
              type="number"
              value={formEdit.precio}
              onChange={(e) => setFormEdit({ ...formEdit, precio: e.target.value })}
              InputProps={{ startAdornment: '$' }}
            />
            <TextField
              fullWidth
              label="Stock"
              type="number"
              value={formEdit.stock}
              onChange={(e) => setFormEdit({ ...formEdit, stock: e.target.value })}
            />
            <FormControlLabel
              control={
                <Switch 
                  checked={formEdit.activo}
                  onChange={(e) => setFormEdit({ ...formEdit, activo: e.target.checked })}
                />
              }
              label="Producto activo"
            />
          </Box>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setOpenDialog(false)}>Cancelar</Button>
          <Button variant="contained" onClick={guardarCambios} startIcon={<Save />}>
            Guardar
          </Button>
        </DialogActions>
      </Dialog>
    </>
  );
};

export default ProductoEditar;