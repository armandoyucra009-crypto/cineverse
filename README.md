# 🎬 CineVerse — Smart TV Streaming App

Aplicación de streaming modular estilo Netflix/CloudStream, optimizada para Smart TV con navegación por D-Pad.

---

## 📁 Estructura del Proyecto

```
cineverse/
├── backend/
│   ├── server.js        ← Servidor Express + endpoint /api/proveedores
│   └── package.json
└── frontend/
    ├── index.html
    ├── css/
    │   ├── main.css     ← Estilos Smart TV
    │   └── player.css   ← Estilos del reproductor
    └── js/
        ├── config.js    ← Configuración y localStorage helpers
        ├── api.js       ← Módulo TMDb + Backend API
        ├── providers.js ← Gestión de proveedores/extensiones
        ├── player.js    ← Reproductor HTML5
        ├── navigation.js← Navegación D-Pad
        └── app.js       ← App principal
```

---

## 🚀 Instalación y Uso

### 1. Instalar dependencias del backend

```bash
cd cineverse/backend
npm install
```

### 2. Iniciar el servidor

```bash
npm start
# Servidor en http://localhost:3000
```

### 3. Abrir la app

Abre tu navegador en `http://localhost:3000`

---

## ⚙️ Configuración

### API Key de TMDb

1. Ve a https://www.themoviedb.org/settings/api
2. Crea una cuenta gratis y obtén tu API Key
3. En CineVerse, ve a **Ajustes** → pega la key → Guardar

---

## 🎮 Navegación por Control Remoto

| Tecla         | Acción                          |
|---------------|---------------------------------|
| ↑ ↓ ← →       | Navegar entre elementos         |
| Enter         | Seleccionar / Abrir             |
| Escape / Back | Cerrar modal o reproductor      |
| Backspace     | Volver                          |

---

## 🔌 Proveedores

- Los proveedores se cargan desde el backend (CloudStream repo)
- Si el repo no responde, se usan proveedores de fallback
- Al instalar un proveedor, se activa automáticamente
- Los candados 🔒 en las tarjetas indican que el contenido no está disponible en el proveedor activo

---

## 🎬 Reproductor

- Usa video HTML5 nativo
- En modo desarrollo reproduce un stream de prueba MP4/M3U8
- Controles adaptados para D-Pad
- Botón "Volver" para regresar a los detalles

---

## 🛠️ Para Android TV / WebOS

Para instalar en Smart TV:
1. Empaqueta el frontend como PWA o usa un WebView
2. Apunta el servidor a tu IP local (ej: `http://192.168.1.X:3000`)
3. En Android TV: usa el navegador o una app tipo "Web Video Cast"
