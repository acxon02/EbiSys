import { useState, useEffect } from 'react';
import { 
  Grid, Card, CardContent, Typography, Box, 
  LinearProgress, Avatar, Paper, Button 
} from '@mui/material';
import { 
  TrendingUp, AttachMoney, ShoppingCart, Inventory, 
  Download, PointOfSale, Category 
} from '@mui/icons-material';
import { 
  LineChart, Line, AreaChart, Area, XAxis, YAxis, 
  CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell 
} from 'recharts';
import api from '../api';
import * as XLSX from 'xlsx';
import jsPDF from 'jspdf';
import 'jspdf-autotable';

const DashboardScreen = () => {
  const [loading, setLoading] = useState(true);
  const [ventas, setVentas] = useState([]);
  const [productos, setProductos] = useState([]);
  const [stats, setStats] = useState({
    ventasHoy: 0,
    totalVentas: 0,
    productosVendidos: 0,
    stockBajo: 0,
    ganancia: 0
  });

  // Cargar datos
  useEffect(() => {
    const cargarDatos = async () => {
      try {
        const [ventasRes, productosRes] = await Promise.all([
          api.get('/ventas/'),
          api.get('/productos/')
        ]);
        
        const ventasData = ventasRes.data;
        const productosData = productosRes.data;
        
        setVentas(ventasData);
        setProductos(productosData);
        
        // Calcular estadísticas
        const hoy = new Date().toISOString().split('T')[0];
        const ventasHoy = ventasData.filter(v => 
          new Date(v.fecha).toISOString().split('T')[0] === hoy
        );
        
        const totalVentasHoy = ventasHoy.reduce((sum, v) => sum + parseFloat(v.total), 0);
        const totalProductosVendidos = ventasData.reduce((sum, v) => {
          if (v.detalles) {
            return sum + v.detalles.reduce((s, d) => s + parseFloat(d.cantidad), 0);
          }
          return sum;
        }, 0);
        
        const stockBajo = productosData.filter(p => p.stock < 10 && p.activo).length;
        
        setStats({
          ventasHoy: totalVentasHoy,
          totalVentas: ventasData.length,
          productosVendidos: totalProductosVendidos,
          stockBajo: stockBajo,
          ganancia: ventasData.reduce((sum, v) => sum + parseFloat(v.total), 0)
        });
        
      } catch (error) {
        console.error("Error cargando dashboard:", error);
      } finally {
        setLoading(false);
      }
    };
    
    cargarDatos();
  }, []);

  // Datos para gráfico de ventas diarias (últimos 7 días)
  const ventasDiarias = () => {
    const ultimos7Dias = [];
    for (let i = 6; i >= 0; i--) {
      const fecha = new Date();
      fecha.setDate(fecha.getDate() - i);
      const fechaStr = fecha.toISOString().split('T')[0];
      const dia = fecha.toLocaleDateString('es', { weekday: 'short' });
      
      const ventasDelDia = ventas.filter(v => 
        new Date(v.fecha).toISOString().split('T')[0] === fechaStr
      );
      const total = ventasDelDia.reduce((sum, v) => sum + parseFloat(v.total), 0);
      
      ultimos7Dias.push({ name: dia, ventas: total });
    }
    return ultimos7Dias;
  };

  // Top productos más vendidos
  const productosTop = () => {
    const ventasPorProducto = {};
    
    ventas.forEach(venta => {
      if (venta.detalles) {
        venta.detalles.forEach(detalle => {
          const nombre = detalle.producto_nombre || detalle.producto?.nombre;
          if (nombre) {
            ventasPorProducto[nombre] = (ventasPorProducto[nombre] || 0) + parseFloat(detalle.cantidad);
          }
        });
      }
    });
    
    const top = Object.entries(ventasPorProducto)
      .map(([name, ventas]) => ({ name, ventas }))
      .sort((a, b) => b.ventas - a.ventas)
      .slice(0, 4);
    
    const colores = ['#6c63ff', '#ff6584', '#ffb347', '#4caf50'];
    return top.map((item, idx) => ({ ...item, color: colores[idx % colores.length] }));
  };

  // Productos con stock bajo
  const productosStockBajo = () => {
    return productos.filter(p => p.stock < 10 && p.activo).slice(0, 5);
  };

  // Exportar reporte a Excel
  const exportarExcel = () => {
    const datos = ventas.map(v => ({
      ID: v.id,
      Fecha: new Date(v.fecha).toLocaleString(),
      Total: v.total,
    }));
    const ws = XLSX.utils.json_to_sheet(datos);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Ventas');
    XLSX.writeFile(wb, `reporte_dashboard.xlsx`);
  };

  // Exportar a PDF
  const exportarPDF = () => {
    const doc = new jsPDF();
    doc.text(`Reporte de Dashboard - ${new Date().toLocaleString()}`, 14, 10);
    
    const tableData = ventas.map(v => [
      v.id,
      new Date(v.fecha).toLocaleDateString(),
      `$${parseFloat(v.total).toFixed(2)}`,
    ]);
    
    doc.autoTable({
      head: [['ID', 'Fecha', 'Total']],
      body: tableData,
      startY: 20,
    });
    
    doc.save(`reporte_dashboard.pdf`);
  };

  if (loading) {
    return <Typography>Cargando dashboard...</Typography>;
  }

  const statsCards = [
    { title: 'Ventas Hoy', value: `$${stats.ventasHoy.toFixed(2)}`, change: '+', icon: <AttachMoney />, color: '#6c63ff' },
    { title: 'Total Ventas', value: stats.totalVentas, change: '', icon: <PointOfSale />, color: '#4caf50' },
    { title: 'Productos Vendidos', value: stats.productosVendidos, change: '', icon: <ShoppingCart />, color: '#ff6584' },
    { title: 'Stock Bajo', value: stats.stockBajo, change: stats.stockBajo > 0 ? '⚠️' : '', icon: <Inventory />, color: '#ffb347' },
  ];

  const topProductos = productosTop();

  return (
    <Box>
      {/* Header */}
      <Box sx={{ mb: 4, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 2 }}>
        <Box>
          <Typography variant="h4" sx={{ fontWeight: 700, color: '#1a1a2e' }}>
            Dashboard
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Resumen de ventas y actividades
          </Typography>
        </Box>
        <Box sx={{ display: 'flex', gap: 1 }}>
          <Button variant="contained" startIcon={<Download />} onClick={exportarExcel} sx={{ bgcolor: '#4caf50', '&:hover': { bgcolor: '#45a049' } }}>
            Excel
          </Button>
          <Button variant="contained" startIcon={<Download />} onClick={exportarPDF} sx={{ bgcolor: '#6c63ff', '&:hover': { bgcolor: '#5a52d5' } }}>
            PDF
          </Button>
        </Box>
      </Box>

      {/* Stats Cards */}
      <Grid container spacing={3} sx={{ mb: 4 }}>
        {statsCards.map((stat, index) => (
          <Grid item xs={12} sm={6} md={3} key={index}>
            <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
              <CardContent>
                <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <Avatar sx={{ bgcolor: `${stat.color}15`, color: stat.color, width: 48, height: 48 }}>
                    {stat.icon}
                  </Avatar>
                  {stat.change && (
                    <Typography variant="caption" sx={{ color: stat.change.startsWith('+') ? '#4caf50' : '#ff6584', fontWeight: 600 }}>
                      {stat.change}
                    </Typography>
                  )}
                </Box>
                <Typography variant="h4" sx={{ fontWeight: 700, mt: 2, color: '#1a1a2e' }}>
                  {typeof stat.value === 'number' ? stat.value.toLocaleString() : stat.value}
                </Typography>
                <Typography variant="body2" color="text.secondary">
                  {stat.title}
                </Typography>
              </CardContent>
            </Card>
          </Grid>
        ))}
      </Grid>

      {/* Charts */}
      <Grid container spacing={3}>
        {/* Gráfico de ventas diarias */}
        <Grid item xs={12} md={7}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Ventas - Últimos 7 días</Typography>
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={ventasDiarias()}>
                  <defs>
                    <linearGradient id="colorVentas" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#6c63ff" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#6c63ff" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e0e0e0" />
                  <XAxis dataKey="name" />
                  <YAxis />
                  <Tooltip formatter={(value) => `$${value.toFixed(2)}`} />
                  <Area type="monotone" dataKey="ventas" stroke="#6c63ff" fillOpacity={1} fill="url(#colorVentas)" />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </Grid>

        {/* Top productos */}
        <Grid item xs={12} md={5}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardContent>
              <Typography variant="h6" sx={{ fontWeight: 600, mb: 2 }}>Top Productos</Typography>
              {topProductos.length > 0 ? (
                topProductos.map((producto, index) => {
                  const maxVentas = topProductos[0]?.ventas || 1;
                  return (
                    <Box key={index} sx={{ mb: 2 }}>
                      <Box sx={{ display: 'flex', justifyContent: 'space-between', mb: 0.5 }}>
                        <Typography variant="body2" noWrap sx={{ maxWidth: '60%' }}>{producto.name}</Typography>
                        <Typography variant="body2" fontWeight={600}>{producto.ventas} uds</Typography>
                      </Box>
                      <LinearProgress 
                        variant="determinate" 
                        value={(producto.ventas / maxVentas) * 100} 
                        sx={{ 
                          borderRadius: 2, 
                          height: 6, 
                          bgcolor: `${producto.color}20`, 
                          '& .MuiLinearProgress-bar': { bgcolor: producto.color } 
                        }}
                      />
                    </Box>
                  );
                })
              ) : (
                <Typography variant="body2" color="text.secondary">No hay ventas registradas</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>

      {/* Productos con stock bajo */}
      <Grid container spacing={3} sx={{ mt: 2 }}>
        <Grid item xs={12}>
          <Card sx={{ borderRadius: 3, boxShadow: '0 2px 10px rgba(0,0,0,0.05)' }}>
            <CardContent>
              <Box sx={{ display: 'flex', alignItems: 'center', gap: 1, mb: 2 }}>
                <Inventory sx={{ color: '#ffb347' }} />
                <Typography variant="h6" sx={{ fontWeight: 600 }}>Productos con Stock Bajo</Typography>
              </Box>
              {productosStockBajo().length > 0 ? (
                <Grid container spacing={2}>
                  {productosStockBajo().map((producto) => (
                    <Grid item xs={12} sm={6} md={4} key={producto.id}>
                      <Paper sx={{ p: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', bgcolor: '#fff8e1' }}>
                        <Box>
                          <Typography variant="body2" fontWeight={600}>{producto.nombre}</Typography>
                          <Typography variant="caption" color="text.secondary">Código: {producto.codigo_barras || 'N/A'}</Typography>
                        </Box>
                        <Typography variant="h6" sx={{ color: '#ff9800', fontWeight: 700 }}>{producto.stock}</Typography>
                      </Paper>
                    </Grid>
                  ))}
                </Grid>
              ) : (
                <Typography variant="body2" color="text.secondary">✓ Todos los productos tienen stock suficiente</Typography>
              )}
            </CardContent>
          </Card>
        </Grid>
      </Grid>
    </Box>
  );
};

export default DashboardScreen;