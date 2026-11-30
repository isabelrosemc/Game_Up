# LEVEL-UP GAMER — Plataforma Fullstack E-Commerce (Evaluación Parcial N° 3)

Bienvenido/a al repositorio oficial del frontend de **Level-Up Gamer**, una aplicación web de comercio electrónico desarrollada con **React**, **Vite** y **Bootstrap**, integrada mediante **API REST** con un backend en **Spring Boot**, seguridad **JWT** y persistencia relacional en **MariaDB / MySQL**.

Este proyecto corresponde a la **Evaluación Parcial N° 3** (*Integrando backend y frontend a la tienda online*) de la asignatura **Desarrollo Fullstack II (DSY1104)** de Duoc UC.

---

## 1. ¿De qué trata este proyecto?

**Level-Up Gamer** es una tienda online enfocada en la comunidad gamer y tecnológica en Chile. Permite explorar productos por categoría, gestionar un carrito de compras, emitir boletas reales con descuento automático de stock en base de datos y administrar usuarios e inventario bajo control de acceso por roles.

### Objetivos y funcionalidades cumplidas en la Evaluación 3:
* **Arquitectura Frontend Modular (React + Vite + Bootstrap):** Interfaz responsiva construida con componentes funcionales reutilizables, React Router y gestión de estado mediante Context API (`AuthContext` y `CarritoContext`).
* **Integración REST con Spring Boot (Axios):** Reemplazo de los datos simulados (*mock data*) por consumo real de endpoints REST (`GET`, `POST`, `PUT`, `DELETE`) para autenticación, categorías, productos, usuarios y boletas, documentados en **Swagger UI**.
* **Autenticación y Seguridad con JWT:** Inicio de sesión y registro con emisión de tokens JWT, interceptor HTTP (`Authorization: Bearer <token>`), renovación de sesión (*refresh token*) y persistencia segura ante recargas de página (`F5`).
* **Control de Acceso por Roles (Backend y Frontend):**
  * **`ADMINISTRADOR`:** Acceso total a la tienda, carrito y panel de gestión (CRUD completo de productos por `codigo` y CRUD de usuarios).
  * **`VENDEDOR`:** Acceso acotado de solo consulta al listado y stock de productos, sin permisos de creación/edición/eliminación ni de compra como cliente.
  * **`CLIENTE`:** Acceso a la tienda pública, carrito y proceso de *checkout* con generación de boleta (`BOL-X`).
* **Reglas de Negocio con Persistencia en Base de Datos:**
  * Validación de mayoría de edad ($\ge 18$ años) en el registro de usuarios.
  * Descuento vitalicio automático del **20%** en el total de compra para cuentas con correo institucional Duoc UC (`@duoc.cl` o `@duocuc.cl`).
  * Generación de boletas con detalle de ítems y descuento automático de `stock` en base de datos tras cada compra confirmada.
* **Pruebas Automatizadas:** Suite de pruebas unitarias y de integración en **Vitest** y **React Testing Library** que verifican lógica de negocio, componentes, persistencia de sesión y contratos de API.

---

## 2. Requisitos previos para ejecutar el sistema completo

Para levantar el entorno Fullstack en local necesitas tener instalados:

1. **Node.js (v18 LTS o superior):** Para ejecutar el frontend en React + Vite ([https://nodejs.org/](https://nodejs.org/)).
2. **Java JDK (17 o superior) y Maven (o Maven Wrapper `./mvnw`):** Para ejecutar el backend en Spring Boot.
3. **MariaDB / MySQL (ej. XAMPP):** Servidor de base de datos relacional activo en el puerto `3306` con la base de datos `levelup_gamer_db` creada.
4. **Git y Visual Studio Code:** Para clonar, inspeccionar y ejecutar ambos repositorios.

---

## 3. Guía paso a paso para levantar Backend y Frontend

> **Importante:** Para que el frontend cargue el catálogo desde la base de datos y permita iniciar sesión o comprar, **el servidor Backend (puerto `8080`) y MariaDB (`3306`) deben estar encendidos** antes de operar en la tienda.

### Paso A: Levantar Base de Datos y Backend (Spring Boot)
1. Inicia el servicio de **MySQL / MariaDB** (por ejemplo desde el panel de control de **XAMPP**) y verifica que exista la base de datos `levelup_gamer_db` con sus datos iniciales cargados.
2. Clona y abre el repositorio público del **Backend** en una terminal:
   ```bash
   git clone <https://github.com/isabelrosemc/levelup-gamer-backend.git>
   cd <levelup-gamer-backend>
   ```
3. Ejecuta la aplicación Spring Boot:
   ```bash
   ./mvnw spring-boot:run
   ```
   *(En Windows PowerShell usa `.\mvnw.cmd spring-boot:run`).*
4. Verifica que el backend esté respondiendo en `http://localhost:8080` y revisa la documentación interactiva de los endpoints en:
   ```text
   http://localhost:8080/swagger-ui/index.html
   ```

### Paso B: Clonar y ejecutar el Frontend (React + Vite)
1. Abre una nueva terminal y clona este repositorio:
   ```bash
   git clone https://github.com/isabelrosemc/Game_Up.git
   cd Game_Up
   ```
2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```
3. *(Opcional)* Si tu backend corre en una URL o puerto distinto a `http://localhost:8080/api`, configura la variable de entorno en un archivo `.env` en la raíz del frontend:
   ```env
   VITE_API_URL=http://localhost:8080/api
   ```
4. Inicia el servidor de desarrollo de Vite:
   ```bash
   npm run dev
   ```
5. Abre en tu navegador el enlace local que entrega Vite:
   ```text
   http://localhost:5173
   ```

> **Para detener los servidores:** Presiona **Ctrl + C** en cada terminal.

---

## 4. ¿Cómo ejecutar las pruebas automatizadas (Testing)?

El proyecto mantiene la batería de pruebas unitarias e incluye pruebas de integración de contratos API (autenticación, sesión persistente y generación de boletas) mediante **Vitest** y **React Testing Library**.

1. En la terminal dentro de `Game_Up`, ejecuta:
   ```bash
   npx vitest run
   ```
   *(También puedes usar `npm test` para ejecutar el modo interactivo).*
2. Para generar el reporte de cobertura de código:
   ```bash
   npm test -- --coverage --run
   ```

---

## 5. Cuentas de Prueba (Base de Datos `levelup_gamer_db`)

Al cargar el script de datos iniciales en MariaDB, dispones de las siguientes cuentas configuradas para validar cada rol y regla de negocio (todas comparten la contraseña `DemoLevelUp2026!`):

* **Administrador:**
  * **Correo:** `admin.demo@levelupgamer.test`
  * **Contraseña:** `DemoLevelUp2026!`
  * **Permisos:** Acceso completo a tienda, compras y panel de administración (`/admin` — gestión de productos y usuarios).
* **Vendedor:**
  * **Correo:** `vendedor.demo@levelupgamer.test`
  * **Contraseña:** `DemoLevelUp2026!`
  * **Permisos:** Acceso acotado en modo consulta (`/admin/productos`) para revisar inventario y stock sin editar, eliminar ni comprar como cliente.
* **Cliente con Beneficio Duoc UC (20% DCTO):**
  * **Correo:** `cliente.demo.2026@duoc.cl`
  * **Contraseña:** `DemoLevelUp2026!`
  * **Permisos:** Compra en tienda aplicando automáticamente el **20% de descuento institucional**.
* **Cliente Regular:**
  * **Correo:** `cliente.demo@levelupgamer.test`
  * **Contraseña:** `DemoLevelUp2026!`
  * **Permisos:** Navegación en catálogo, carrito y emisión de boletas sin descuento institucional.

---

## 6. Estructura general del Frontend (`Game_Up`)

* **`public/`**: Recursos estáticos, logotipos, banners e imágenes de productos (`/img/img-productos/`).
* **`src/services/`**: Capa de comunicación HTTP con el backend:
  * `api.js`: Instancia centralizada de Axios con interceptores para adjuntar el token JWT y gestionar renovación de sesión.
  * `authService.js`: Registro, inicio de sesión, perfil actual y cierre de sesión.
  * `catalogoService.js`: Consumo CRUD de productos y categorías (`/productos`, `/categorias`).
  * `boletaService.js`: Emisión de órdenes/boletas en el proceso de *checkout* (`/boletas`).
  * `usuarioService.js`: Gestión administrativa de usuarios (`/usuarios`).
* **`src/context/`**: Contextos globales de React (`AuthContext.jsx` para sesión persistente y control de roles; `CarritoContext.jsx` para el estado del carrito).
* **`src/components/`**: Componentes reutilizables (`Navbar`, `Footer`, `ProductCard`, `FormField`, `AdminLayout`, entre otros).
* **`src/pages/`**: Vistas organizadas en `tienda/` (Catálogo, Detalle, Carrito, Checkout, CompraExitosa, Login, Registro) y `admin/` (Dashboard, Productos, Usuarios).
* **`src/utils/`**: Utilidades de validación (RUN, edad mínima, correos Duoc), formateo de moneda CLP y cálculos de precios/descuentos.
* **`src/test/`**: Suites de pruebas automatizadas en Vitest (`Area01` a `Area10` e `IntegracionAuthBoletas.test.jsx`).

---

## 7. Documentación y Entregables Asociados

* **Repositorio Frontend:** (https://github.com/isabelrosemc/Game_Up)
* **Repositorio Backend:** (https://github.com/isabelrosemc/levelup-gamer-backend.git)
* **Documentos del proyecto:**
  * Especificación de Requisitos de Software (**ERS** actualizado).
  * **Documento de Integración y APIs** (modelo relacional, endpoints REST, seguridad JWT y evidencias de pruebas).
  * **Manual de Usuario** (flujos detallados por rol con capturas de pantalla).

---

* **Asignatura:** Desarrollo Fullstack II (DSY1104) — Duoc UC
* **Evaluación:** Evaluación Parcial N° 3 (40% de la ponderación semestral)