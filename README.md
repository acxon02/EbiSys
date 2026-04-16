# POS - Proyecto

Este repositorio contiene un backend en Django (REST API) y un frontend en React (Vite).

**Resumen:**
- Backend: Django + Django REST Framework (apps: `productos`, `ventas`, `auth_app`).
- Frontend: React + Vite (carpeta `frontend`).


**Requisitos previos**
- Python 3.10 o superior
- Node.js 18 LTS o superior (incluye `npm`)
- SQLite3 (ya se incluye en `backend/db.sqlite3` para desarrollo)
- Git (opcional)

**Instalación y ejecución (local)**

1) Backend (Django)

- Entrar a la carpeta del backend:

  ```powershell
  cd backend
  ```

- Usar el entorno virtual incluido `backend/entorno` (opcional):

  - PowerShell:

    ```powershell
    .\entorno\Scripts\Activate.ps1
    ```

  - CMD:

    ```cmd
    .\entorno\Scripts\activate.bat
    ```

- Instalar dependencias (si no existe `requirements.txt`, instalar manualmente):

  ```bash
  pip install -r requirements.txt || pip install django djangorestframework django-cors-headers
  ```

- Ejecutar migraciones y crear usuario admin por defecto (comando incluido):

  ```bash
  python manage.py migrate
  python manage.py crear_admin
  ```

  El comando `crear_admin` crea un usuario administrador por defecto `admin / 1234` si no existe.

- Iniciar el servidor de desarrollo (por defecto en `http://127.0.0.1:8000`):

  ```bash
  python manage.py runserver
  ```

2) Frontend (React + Vite)

- Entrar a la carpeta del frontend e instalar dependencias:

  ```bash
  cd frontend
  npm install
  npm run dev
  ```

  El frontend por defecto corre en `http://localhost:5173`.

**Variables de entorno**

- Hay un ejemplo de variables en: [backend/.env.example](backend/.env.example#L1). Copiar a `.env` y adaptar.
- Variables comunes (ejemplo en `.env.example`):
  - `SECRET_KEY` — la clave secreta de Django (producción).
  - `DEBUG` — `True` o `False`.
  - `ALLOWED_HOSTS` — hosts permitidos.
  - `DB_NAME`, `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT` — para PostgreSQL si se usa.

Nota: el proyecto actual usa SQLite por defecto (ver `backend/proyecto_pv/settings.py`). Para usar variables de entorno, actualice `settings.py` para leer desde `os.environ` o use `python-decouple`.

**API - Endpoints principales**

Base: `http://127.0.0.1:8000/api/`

- Productos
  - `GET /api/productos/` — Listar productos
    - Query params: ninguno definido (puede añadirse filtrado en el frontend)
    - Respuesta: lista de objetos `Producto` con campos:
      - `id`, `nombre`, `codigo_barras`, `precio`, `precio_mayoreo`, `cantidad_mayoreo`, `stock`, `es_granel`, `activo`, `creado_en`

  - `POST /api/productos/` — Crear producto
    - Body (JSON):
      ```json
      {
        "nombre": "Producto X",
        "codigo_barras": "12345",
        "precio": "10.00",
        "precio_mayoreo": "8.00",
        "cantidad_mayoreo": 10,
        "stock": "100.00",
        "es_granel": false,
        "activo": true
      }
      ```
    - Respuesta: el objeto `Producto` creado (201) o errores 400 con validaciones (precio >=0, stock >=0, cantidad_mayoreo >=1, precio_mayoreo <= precio).

  - `GET /api/productos/{id}/` — Obtener detalle de producto
  - `PUT/PATCH /api/productos/{id}/` — Actualizar producto (enviar campos a modificar)
  - `DELETE /api/productos/{id}/` — Eliminar producto

- Ventas
  - `GET /api/ventas/` — Listar ventas (ordenadas por fecha desc)

  - `POST /api/ventas/` — Crear una venta
    - Body (JSON):
      ```json
      {
        "detalles": [
          {"producto": 1, "cantidad": 2},
          {"producto": 3, "cantidad": 1.5}
        ]
      }
      ```
    - Reglas: cada `producto` debe existir y tener stock suficiente; si `precio_mayoreo` existe y la `cantidad` >= `cantidad_mayoreo`, se utiliza `precio_mayoreo`.
    - Respuesta: objeto `Venta` con `id`, `fecha`, `total` y `detalles_leidos` (201) o error 400 con razón (venta sin detalles, producto inexistente, stock insuficiente, etc.).

  - `GET /api/ventas/{id}/` — Obtener detalle de venta
  - `GET /api/ventas/{id}/detalles/` — Obtener lista de detalles de una venta (acción custom en el ViewSet)

- Autenticación / Gestión de usuario (endpoints simples implementados en `auth_app`)
  - `POST /api/login/` — Login
    - Body: `{"username": "admin", "password": "1234"}`
    - Respuesta (200): `{"success": true, "user": {id, username, es_admin, creado_en}}`
    - Errores: 401 para credenciales inválidas.

  - `POST /api/change-credentials/` — Cambiar o crear credenciales del admin
    - Body: `{"new_username": "nuevo", "new_password": "clave"}`
    - Respuesta: `{'success': True, 'message': 'Credenciales actualizadas'}`

  - `GET /api/verificar-usuario/` — Verifica si existe usuario admin (dev)
    - Respuesta: `{'exists': true, 'username': 'admin'}` o `{'exists': false}`

**Errores comunes y códigos HTTP**
- 200 OK — petición exitosa
- 201 Created — recurso creado
- 400 Bad Request — datos inválidos / validaciones
- 401 Unauthorized — credenciales inválidas
- 404 Not Found — recurso no existe

**Swagger / OpenAPI (recomendado)**

Se recomienda exponer documentación interactiva con Swagger. Una opción ligera es `drf-spectacular` o `drf-yasg`.

Ejemplo mínimo con `drf-spectacular`:

1. Instalar:

```bash
pip install drf-spectacular
```

2. Agregar a `INSTALLED_APPS` en `backend/proyecto_pv/settings.py`:

```python
INSTALLED_APPS += [
    'drf_spectacular',
]

REST_FRAMEWORK = {
    'DEFAULT_SCHEMA_CLASS': 'drf_spectacular.openapi.AutoSchema',
}
```

3. Añadir rutas en `backend/proyecto_pv/urls.py`:

```python
from drf_spectacular.views import SpectacularAPIView, SpectacularSwaggerView

urlpatterns += [
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
]
```

Luego abrir `http://127.0.0.1:8000/api/docs/` para ver la interfaz interactiva.

**Siguientes pasos recomendados**
- Añadir `requirements.txt` con versiones exactas para reproducibilidad.
- Añadir configuración para leer `.env` en `settings.py` (ej. `python-decouple` o `django-environ`).
- Exponer Swagger en un entorno de desarrollo y documentar respuestas con ejemplos más detallados.

---

Archivo con variables de ejemplo: [backend/.env.example](backend/.env.example#L1)
