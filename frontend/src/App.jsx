import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { useState } from 'react';
import { 
  AppBar, Toolbar, Typography, Box, Container, 
  Drawer, List, ListItem, ListItemIcon, ListItemText,
  ListItemButton, IconButton, Avatar, Dialog, Divider
} from '@mui/material';
import {
  PointOfSale, AddBox, Edit, Inventory, 
  Assessment, Menu as MenuIcon,
  Dashboard, QrCodeScanner, Logout, LockReset
} from '@mui/icons-material';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './components/Login';
import ChangeCredentials from './components/ChangeCredentials';
import DashboardScreen from './components/DashboardScreen';
import PantallaCobro from './components/PantallaCobro';
import ProductoAlta from './components/ProductoAlta';
import ProductoEditar from './components/ProductoEditar';
import Inventario from './components/Inventario';
import Reportes from './components/Reportes';
import InventarioDiario from './components/InventarioDiario';

const drawerWidth = 260;

// Componente principal protegido
function AppContent() {
  const { user, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openCredenciales, setOpenCredenciales] = useState(false);

  const handleDrawerToggle = () => {
    setMobileOpen(!mobileOpen);
  };

  const menuItems = [
    { text: 'Dashboard', icon: <Dashboard />, path: '/' },
    { text: 'Punto de Venta', icon: <PointOfSale />, path: '/venta' },
    { text: 'Alta Producto', icon: <AddBox />, path: '/alta' },
    { text: 'Editar Producto', icon: <Edit />, path: '/editar' },
    { text: 'Inventario', icon: <Inventory />, path: '/inventario' },
    { text: 'Inventario Diario', icon: <QrCodeScanner />, path: '/inventario-diario' },
    { text: 'Reportes', icon: <Assessment />, path: '/reportes' },
  ];

  const drawer = (
    <Box sx={{ mt: 4 }}>
      <Box sx={{ textAlign: 'center', mb: 4 }}>
        <Typography variant="h5" sx={{ fontWeight: 700, color: '#1a1a2e' }}>
          EbiSys
        </Typography>
        <Typography variant="caption" color="text.secondary">
          Punto de Venta
        </Typography>
      </Box>
      <List>
        {menuItems.map((item) => (
          <ListItem key={item.text} disablePadding sx={{ display: 'block' }}>
            <ListItemButton
              component={Link}
              to={item.path}
              onClick={() => setMobileOpen(false)}
              sx={{
                borderRadius: 2,
                mx: 1,
                mb: 0.5,
                '&:hover': { bgcolor: 'rgba(26, 26, 46, 0.05)' }
              }}
            >
              <ListItemIcon sx={{ color: '#6c63ff', minWidth: 40 }}>
                {item.icon}
              </ListItemIcon>
              <ListItemText primary={item.text} />
            </ListItemButton>
          </ListItem>
        ))}
      </List>
      
      <Divider sx={{ my: 2 }} />
      
      <List>
        <ListItem disablePadding sx={{ display: 'block' }}>
          <ListItemButton
            onClick={() => setOpenCredenciales(true)}
            sx={{ borderRadius: 2, mx: 1, mb: 0.5 }}
          >
            <ListItemIcon sx={{ color: '#ff9800', minWidth: 40 }}>
              <LockReset />
            </ListItemIcon>
            <ListItemText primary="Cambiar Credenciales" />
          </ListItemButton>
        </ListItem>
        <ListItem disablePadding sx={{ display: 'block' }}>
          <ListItemButton
            onClick={logout}
            sx={{ borderRadius: 2, mx: 1, mb: 0.5 }}
          >
            <ListItemIcon sx={{ color: '#f44336', minWidth: 40 }}>
              <Logout />
            </ListItemIcon>
            <ListItemText primary="Cerrar Sesión" />
          </ListItemButton>
        </ListItem>
      </List>
    </Box>
  );

  // Si no hay usuario autenticado, mostrar login
  if (!user) {
    return <Login />;
  }

  return (
    <Box sx={{ display: 'flex', bgcolor: '#f5f5f5', minHeight: '100vh' }}>
      {/* App Bar */}
      <AppBar 
        position="fixed" 
        sx={{ 
          bgcolor: 'white', 
          boxShadow: 'none', 
          borderBottom: '1px solid #e0e0e0',
          zIndex: (theme) => theme.zIndex.drawer + 1
        }}
      >
        <Toolbar>
          <IconButton
            color="inherit"
            edge="start"
            onClick={handleDrawerToggle}
            sx={{ mr: 2, display: { sm: 'none' }, color: '#1a1a2e' }}
          >
            <MenuIcon />
          </IconButton>
          <Typography variant="h6" noWrap component="div" sx={{ flexGrow: 1, color: '#1a1a2e', fontWeight: 600 }}>
            EbiSys
          </Typography>
          <Box sx={{ display: 'flex', alignItems: 'center', gap: 2 }}>
            <Typography variant="body2" color="text.secondary">
              {user.username}
            </Typography>
            <Avatar sx={{ bgcolor: '#6c63ff', width: 32, height: 32 }}>
              {user.username.charAt(0).toUpperCase()}
            </Avatar>
          </Box>
        </Toolbar>
      </AppBar>

      {/* Drawer - versión móvil (temporal) */}
      <Drawer
        variant="temporary"
        open={mobileOpen}
        onClose={handleDrawerToggle}
        ModalProps={{ keepMounted: true }}
        sx={{
          display: { xs: 'block', sm: 'none' },
          '& .MuiDrawer-paper': { boxSizing: 'border-box', width: drawerWidth, bgcolor: 'white' },
        }}
      >
        {drawer}
      </Drawer>

      {/* Drawer - versión desktop (permanente) */}
      <Drawer
        variant="permanent"
        sx={{
          display: { xs: 'none', sm: 'block' },
          '& .MuiDrawer-paper': { 
            boxSizing: 'border-box', 
            width: drawerWidth, 
            bgcolor: 'white', 
            borderRight: '1px solid #e0e0e0',
            position: 'fixed',
            height: '100vh'
          },
        }}
      >
        {drawer}
      </Drawer>

      {/* Main content */}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 3,
          width: { sm: `calc(100% - ${drawerWidth}px)` },
          ml: { sm: `${drawerWidth}px` },
          mt: 8
        }}
      >
        <Container maxWidth="xl">
          <Routes>
            <Route path="/" element={<DashboardScreen />} />
            <Route path="/venta" element={<PantallaCobro />} />
            <Route path="/alta" element={<ProductoAlta />} />
            <Route path="/editar" element={<ProductoEditar />} />
            <Route path="/inventario" element={<Inventario />} />
            <Route path="/inventario-diario" element={<InventarioDiario />} />
            <Route path="/reportes" element={<Reportes />} />
          </Routes>
        </Container>
      </Box>

      {/* Dialog para cambiar credenciales */}
      <Dialog open={openCredenciales} onClose={() => setOpenCredenciales(false)} maxWidth="sm" fullWidth>
        <ChangeCredentials onClose={() => setOpenCredenciales(false)} />
      </Dialog>
    </Box>
  );
}

// App principal con AuthProvider
function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <AppContent />
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;