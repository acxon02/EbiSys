import { useState } from 'react';
import { Card, CardHeader, CardContent, TextField, Button, Grid, Alert, Box, Divider, Switch, FormControlLabel, Typography, FormGroup } from '@mui/material';
import { Save, QrCode, Print, Scale } from '@mui/icons-material';
import api from '../api';
import Barcode from 'react-barcode';

const ProductoAlta = () => {
  const [form, setForm] = useState({ 
    nombre: '', 
    codigo_barras: '', 
    precio: '', 
    precio_mayoreo: '',
    cantidad_mayoreo: 1,
    stock: '',
    es_granel: false,
    activo: true 
  });
  const [mensaje, setMensaje] = useState(null);
  const [codigoGenerado, setCodigoGenerado] = useState('');

  const generarCodigoPropio = () => {
    const nuevoCodigo = `EBI${Date.now()}`;
    setForm({ ...form, codigo_barras: nuevoCodigo });
    setCodigoGenerado(nuevoCodigo);
    setMensaje({ type: 'success', text: 'Código generado exitosamente' });
    setTimeout(() => setMensaje(null), 3000);
  };

  const imprimirCodigo = () => {
    const ventana = window.open('');
    ventana.document.write(`
      <html>
        <head>
          <title>Imprimir Código - ${form.nombre}</title>
          <style>
            body { display: flex; justify-content: center; align-items: center; height: 100vh; font-family: Arial; }
            .container { text-align: center; padding: 20px; border: 1px solid #ccc; }
            .nombre { margin-top: 10px; font-size: 14px; }
            .precio { margin-top: 5px; font-size: 12px; color: #666; }
            @media print {
              body { margin: 0; padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <img src="https://barcode.tec-it.com/barcode.ashx?data=${form.codigo_barras}&code=Code128&dpi=96" />
            <div class="nombre">${form.nombre}</div>
            <div class="precio">$${form.precio} ${form.es_granel ? '/ kg' : ''}</div>
            <div class="no-print" style="margin-top: 20px;">
              <button onclick="window.print()">Imprimir</button>
              <button onclick="window.close()">Cerrar</button>
            </div>
          </div>
          <script>
            window.onload = () => { setTimeout(() => window.print(), 500); }
          </script>
        </body>
      </html>
    `);
    ventana.document.close();
  };

  const guardarProducto = async () => {
    if (!form.nombre || !form.precio) {
      setMensaje({ type: 'error', text: 'Nombre y precio son obligatorios' });
      return;
    }
    
    try {
      await api.post('/productos/', {
        ...form,
        precio: parseFloat(form.precio),
        precio_mayoreo: form.precio_mayoreo ? parseFloat(form.precio_mayoreo) : null,
        cantidad_mayoreo: parseInt(form.cantidad_mayoreo) || 1,
        stock: parseFloat(form.stock) || 0,
      });
      setMensaje({ type: 'success', text: 'Producto guardado exitosamente' });
      setForm({ nombre: '', codigo_barras: '', precio: '', precio_mayoreo: '', cantidad_mayoreo: 1, stock: '', es_granel: false, activo: true });
      setCodigoGenerado('');
      setTimeout(() => setMensaje(null), 3000);
    } catch {
      setMensaje({ type: 'error', text: 'Error al guardar producto' });
    }
  };

  return (
    <>
      {mensaje && <Alert severity={mensaje.type} sx={{ mb: 3 }} onClose={() => setMensaje(null)}>{mensaje.text}</Alert>}

      <Grid container spacing={3}>
        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="Datos del Producto" />
            <Divider />
            <CardContent>
              <TextField fullWidth label="Nombre del producto *" value={form.nombre} onChange={(e) => setForm({ ...form, nombre: e.target.value })} sx={{ mb: 2 }} />
              
              <TextField fullWidth label="Código de barras" value={form.codigo_barras} onChange={(e) => setForm({ ...form, codigo_barras: e.target.value })} sx={{ mb: 2 }} helperText="Opcional - puede generarlo automáticamente" />
              
              <Button variant="outlined" onClick={generarCodigoPropio} startIcon={<QrCode />} sx={{ mb: 2 }}>
                Generar código automático
              </Button>

              {codigoGenerado && (
                <Box sx={{ textAlign: 'center', my: 2, p: 2, border: '1px solid #e0e0e0', borderRadius: 2 }}>
                  <Barcode value={codigoGenerado} width={1.5} height={40} />
                  <Button variant="contained" size="small" onClick={imprimirCodigo} startIcon={<Print />} sx={{ mt: 1 }}>
                    Imprimir etiqueta
                  </Button>
                </Box>
              )}
              
              <FormGroup sx={{ mb: 2 }}>
                <FormControlLabel
                  control={<Switch checked={form.es_granel} onChange={(e) => setForm({ ...form, es_granel: e.target.checked })} />}
                  label={<Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}><Scale fontSize="small" /> Venta a granel (kg, litros, etc.)</Box>}
                />
              </FormGroup>
              
              <TextField fullWidth label={`Precio ${form.es_granel ? 'por kg/litro' : 'normal'} *`} type="number" value={form.precio} onChange={(e) => setForm({ ...form, precio: e.target.value })} sx={{ mb: 2 }} InputProps={{ startAdornment: '$' }} />
              
              <Divider sx={{ my: 2 }} />
              <Typography variant="subtitle2" sx={{ mb: 1 }}>Venta por Mayor (opcional)</Typography>
              
              <TextField fullWidth label="Precio por mayor" type="number" value={form.precio_mayoreo} onChange={(e) => setForm({ ...form, precio_mayoreo: e.target.value })} sx={{ mb: 2 }} InputProps={{ startAdornment: '$' }} helperText="Dejar vacío si no aplica" />
              
              <TextField fullWidth label={`Cantidad para mayor (${form.es_granel ? 'kg/litros' : 'unidades'})`} type="number" value={form.cantidad_mayoreo} onChange={(e) => setForm({ ...form, cantidad_mayoreo: e.target.value })} sx={{ mb: 2 }} helperText="Ej: 10 kg o 10 unidades para precio especial" />
              
              <TextField fullWidth label={`Stock inicial (${form.es_granel ? 'kg/litros' : 'unidades'})`} type="number" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} sx={{ mb: 2 }} />
              
              <FormControlLabel control={<Switch checked={form.activo} onChange={(e) => setForm({ ...form, activo: e.target.checked })} />} label="Producto activo" />
              
              <Button fullWidth variant="contained" onClick={guardarProducto} startIcon={<Save />} sx={{ mt: 2 }} size="large">
                Guardar Producto
              </Button>
            </CardContent>
          </Card>
        </Grid>

        <Grid item xs={12} md={6}>
          <Card>
            <CardHeader title="Información" />
            <Divider />
            <CardContent>
              <Alert severity="info">
                <Typography variant="body2">
                  <strong>💡 Tipos de venta:</strong>
                  <br />
                  • <strong>Normal:</strong> Productos por unidad (ej: camisas, zapatos)
                  <br />
                  • <strong>Granel:</strong> Productos por peso/volumen (ej: carne, frutas, líquidos)
                  <br />
                  • <strong>Mayoreo:</strong> Precio especial al comprar cierta cantidad
                </Typography>
              </Alert>
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </>
  );
};

export default ProductoAlta;