# Level-Up Gamer — Frontend

Aplicación de comercio electrónico para productos gamer, desarrollada con **React, Vite y Bootstrap**. El frontend consume una **API REST en Spring Boot** que gestiona usuarios, autenticación, inventario, compras y boletas persistidas en **MariaDB**.

Proyecto académico de **Desarrollo Fullstack II (DSY1104) — Duoc UC**.

> **Estado de la integración documentada:** se verificaron el inicio de sesión, el registro, una compra con descuento de stock, el CRUD administrativo y la consulta de boletas contra el backend local. En la última ejecución informada, la compilación y ESLint finalizaron correctamente y **63 de 63 pruebas Vitest** pasaron. Estas evidencias corresponden al entorno de desarrollo; no representan una auditoría de producción.

## 1. Repositorios y rama principal

| Componente | Repositorio | Rama de referencia |
| --- | --- | --- |
| Frontend React | [isabelrosemc/Game_Up](https://github.com/isabelrosemc/Game_Up) | `main` |
| Backend Spring Boot | [isabelrosemc/levelup-gamer-backend](https://github.com/isabelrosemc/levelup-gamer-backend) | `main` |

**Versión principal:** este README está preparado para publicarse en la rama `main` del frontend, junto con la integración de React y Spring Boot. El backend ya se integró a su propia rama `main`. Para instalar el sistema, utiliza `main` en ambos repositorios. Las ramas `fix/integracion-frontend-backend` y `tarea/backend-integracion-mysql` corresponden al desarrollo previo a la integración.

## 2. Funcionalidades
- Catálogo público de productos, búsqueda, categorías, detalle de producto y carrito.

- Registro de clientes con validación de **RUN chileno (módulo 11)**, mayoría de edad (**18 años**) y campos obligatorios.

- Inicio de sesión con JWT emitido por Spring Boot; renovación de acceso mediante una cookie `HttpOnly` de refresh token.

- Control de acceso por rol, tanto en la navegación de React como en Spring Security.

- Checkout conectado a `POST /api/boletas`: el backend valida precios, descuentos y stock, genera la boleta y actualiza el inventario.

- Comprobante consultable nuevamente desde la API después de recargar la página.

- CRUD administrativo de productos y usuarios, con confirmación de la operación por parte del backend antes de actualizar la interfaz.

- Consulta de boletas y detalles para personal autorizado; historial propio para clientes.

- Pruebas unitarias y de componentes con Vitest y React Testing Library.

### Permisos por rol
| Rol | Funciones principales |
| --- | --- |
| **CLIENTE** | Consultar el catálogo, utilizar el carrito, crear compras y consultar **sus propias boletas** en `/mis-compras`. |
| **VENDEDOR** | Consultar productos, stock y todas las boletas y sus detalles. **No** puede crear, modificar o eliminar productos ni usuarios; tampoco registrar compras con su rol de vendedor. |
| **ADMINISTRADOR** | Administrar productos y usuarios; consultar boletas y sus detalles; acceder al catálogo y realizar compras. |

Las restricciones visuales de React **no sustituyen** a la autorización del servidor. Spring Security valida las operaciones protegidas y el acceso de un cliente a sus propias boletas.

### Reglas de compra
- **Entrega estándar:** $3.990 CLP. **Entrega express:** $6.990 CLP.

- Las cuentas con correos `@duoc.cl` o `@profesor.duoc.cl` reciben un **20 % de descuento institucional sobre el subtotal**, aplicado por el backend según sus reglas de negocio.

- El backend obtiene los precios vigentes, calcula el total definitivo, comprueba el stock y lo descuenta cuando la compra se registra correctamente.

- Si la solicitud falla, la interfaz informa el error y conserva el carrito; no genera una boleta de respaldo en el navegador. Ante una conexión interrumpida, revisa **Mis compras** antes de reintentar para evitar duplicados.

- **El pago bancario es simulado.** No existe una pasarela de pago real ni se realizan cargos. **No ingreses números de tarjeta reales** en este proyecto de demostración.

## 3. Tecnologías
**Frontend:** React 19, Vite 8, React Router 7, Bootstrap 5, Axios y Context API (`AuthContext`, `CarritoContext`).

**Calidad:** ESLint 10, Vitest 5, React Testing Library, jsdom y cobertura V8.

**Servicios complementarios:** Spring Boot 4, Java 21, Spring Security (JWT + BCrypt), JPA/Hibernate, MariaDB y Swagger/OpenAPI.

## 4. Requisitos previos
Para ejecutar el sistema completo en un equipo local:

- **Node.js:** se recomienda **Node 22.22.2 o una versión compatible de Node 24**. Las versiones instaladas de Vite 8 y Vitest 5 requieren Node moderno; **Node 18 no es suficiente**.

- **Java JDK 21** para el backend Spring Boot 4.

- **MariaDB** (por ejemplo, la incluida en XAMPP) en `localhost:3306`.

- **Git** y una terminal (PowerShell en Windows, u otra equivalente).

- Dos terminales disponibles: una para Spring Boot y otra para React.

> En Windows PowerShell se usa `npm.cmd` en los ejemplos para evitar el bloqueo de `npm.ps1` por la política de ejecución de scripts. No hace falta abrir VS Code como administrador.

## 5. Instalación y ejecución local
### 5.1 Base de datos
Inicia **MySQL/MariaDB** desde XAMPP y verifica la existencia de la base de datos `levelup_gamer_db`. Si aún no existe, puedes crearla desde phpMyAdmin o ejecutando:

```sql

CREATE DATABASE IF NOT EXISTS levelup_gamer_db

  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

```

El backend debe tener configuradas las credenciales de la base de datos en su `application.properties` o en variables de entorno. La configuración local usada durante las pruebas utiliza MariaDB en `localhost:3306`. **No emplees un usuario `root` sin contraseña fuera del entorno local de desarrollo.**

La creación del esquema no equivale a cargar productos o cuentas de demostración. Para esas pruebas se necesitan datos iniciales en MariaDB o registrarlos mediante la aplicación.

### 5.2 Backend — Spring Boot
Si aún no tienes el repositorio:

```powershell

git clone --branch main https://github.com/isabelrosemc/levelup-gamer-backend.git

cd levelup-gamer-backend

```

Antes de arrancar, configura `JWT_SECRET` en **la misma terminal PowerShell** desde la que iniciarás Spring Boot:

```powershell

$bytes = New-Object byte[] 32

$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()

$rng.GetBytes($bytes)

$rng.Dispose()

$env:JWT_SECRET = [Convert]::ToBase64String($bytes)

.\mvnw.cmd spring-boot:run

```

- El valor es una clave de **32 bytes codificada en Base64**. **No** se debe subir a GitHub ni guardar en archivos públicos.

- Una clave distinta invalida los JWT emitidos con la clave anterior, pero no elimina usuarios ni contraseñas de MariaDB.

- El servidor debe arrancar en `http://localhost:8080`.

- Documentación de la API: [Swagger UI](http://localhost:8080/swagger-ui.html).

Si el repositorio del backend ya está clonado, entra a su carpeta y actualiza `main` (`git switch main` y `git pull --ff-only origin main`) antes de ejecutar Maven. La configuración de `JWT_SECRET` debe repetirse al abrir una nueva sesión de PowerShell, salvo que exista una configuración local segura y persistente.

### 5.3 Frontend — React/Vite
Abre **otra terminal**. Para obtener la versión principal del frontend:

```powershell

git clone --branch main https://github.com/isabelrosemc/Game_Up.git

cd Game_Up

npm.cmd ci

```

Si ya trabajas en `D:\Games\Game_Up`, **no vuelvas a clonar**: abre esa carpeta, selecciona `main` con `git switch main` y, después de completar el merge, actualízala con `git pull --ff-only origin main`.

La API local utiliza por defecto `http://localhost:8080/api`. Para configurarla explícitamente, crea un archivo `.env` en la raíz del frontend:

```dotenv

VITE_API_URL=http://localhost:8080/api

```

Esta variable **sí es leída** por `src/services/api.js`. Reinicia Vite si cambias `.env`. Las variables que comienzan con `VITE_` se incluyen en el cliente, por lo que **nunca deben contener contraseñas, claves JWT u otros secretos**.

Inicia React:

```powershell

npm.cmd run dev

```

Abre la dirección indicada por Vite; normalmente es [http://localhost:5173](http://localhost:5173).

| Servicio | Dirección local habitual |
| --- | --- |
| React/Vite | `http://localhost:5173` |
| API Spring Boot | `http://localhost:8080/api` |
| Swagger | `http://localhost:8080/swagger-ui.html` |
| phpMyAdmin (si Apache de XAMPP está activo) | `http://localhost/phpmyadmin/` |

Para detener un servidor, usa **Ctrl + C** en su terminal. Si frontend y backend se ejecutan en computadores diferentes, `localhost` no apunta al otro computador: se debe configurar una dirección accesible y permitirla en CORS.

## 6. API utilizada por el frontend
La instancia Axios se encuentra en `src/services/api.js`, con `withCredentials: true`. El token de acceso se envía con `Authorization: Bearer \<JWT>` en solicitudes protegidas. Al recibir un `401` en una petición no relacionada con autenticación, el cliente intenta renovar el acceso mediante `/auth/refresh`.

| Método | Ruta (prefijo `/api`) | Acceso / uso |
| --- | --- | --- |
| `POST` | `/auth/register` | Público: registrar CLIENTE. |
| `POST` | `/auth/login` | Público: obtener JWT y cookie de renovación. |
| `POST` | `/auth/refresh` | Renovar acceso con la cookie de refresh token. |
| `POST` | `/auth/logout` | Cerrar sesión y solicitar revocación del refresh token. |
| `GET` | `/productos`, `/productos/{codigo}` | Catálogo público. |
| `GET` | `/categorias` | Consulta pública de categorías. |
| `POST`, `PUT`, `DELETE` | `/productos`, `/productos/{codigo}` | Solo ADMINISTRADOR. |
| `GET`, `POST`, `PUT`, `DELETE` | `/usuarios`, `/usuarios/{id}` | Solo ADMINISTRADOR. |
| `POST` | `/boletas` | CLIENTE o ADMINISTRADOR: registrar compra. |
| `GET` | `/boletas/mias` | CLIENTE o ADMINISTRADOR: historial propio. |
| `GET` | `/boletas`, `/boletas/{id}` | Listado global para ADMINISTRADOR/VENDEDOR; el detalle por ID también permite CLIENTE si la boleta es propia. |

**Nota:** la autorización exacta depende de Spring Security. Swagger contiene los contratos y DTO completos; la tabla anterior es una guía de integración.

## 7. Rutas principales de React
| Ruta | Vista |
| --- | --- |
| `/` | Inicio de la tienda. |
| `/productos`, `/productos/:codigo` | Catálogo y detalle de producto. |
| `/carrito`, `/checkout` | Carrito y finalización de la compra. |
| `/compra/exitosa/:id` | Comprobante recuperado desde Spring Boot. |
| `/login`, `/registro` | Autenticación y registro. |
| `/mis-compras`, `/mis-compras/:id` | Historial y detalle de boletas del cliente. |
| `/admin` | Panel principal del administrador. |
| `/admin/productos` | Consulta de productos; vendedor en modo solo lectura. |
| `/admin/productos/nuevo`, `/admin/productos/editar/:codigo` | Formularios de ADMINISTRADOR. |
| `/admin/usuarios`, `/admin/usuarios/nuevo`, `/admin/usuarios/editar/:run` | Gestión de usuarios para ADMINISTRADOR. |
| `/admin/boletas`, `/admin/boletas/:id` | Listado y detalle de boletas para ADMINISTRADOR/VENDEDOR. |

## 8. Pruebas, lint y cobertura
Desde la raíz del frontend, ejecuta:

```powershell

npm.cmd run lint

npm.cmd run build

npm.cmd run test -- --run

npm.cmd run test:coverage

npm.cmd audit

```

| Comando | Función |
| --- | --- |
| `npm.cmd run dev` | Servidor Vite de desarrollo. |
| `npm.cmd run build` | Compilación para distribución en `dist/`. |
| `npm.cmd run preview` | Vista local de la compilación generada. |
| `npm.cmd run lint` | Análisis ESLint. |
| `npm.cmd run test -- --run` | Ejecución no interactiva de todas las pruebas Vitest. |
| `npm.cmd run test:coverage` | Pruebas y reporte de cobertura V8 en `coverage/`. |
| `npm.cmd audit` | Auditoría de dependencias npm. |

### Últimos resultados informados (entorno local, previos a la publicación en `main`)
- **ESLint:** 0 errores.

- **Vite:** compilación correcta.

- **Vitest:** **63/63 pruebas aprobadas**, distribuidas en **19 archivos**.

- **Cobertura global (V8):** sentencias **64,72 %**, ramas **58,29 %**, funciones **61,07 %**, líneas **67,82 %**.

Estos números son una medición puntual, no objetivos mínimos ni una garantía de cobertura en futuras versiones. El reporte HTML se puede abrir desde `coverage/index.html` después de ejecutar la cobertura.

## 9. Organización del código
```text

Game_Up/

├── public/                    # Imágenes, íconos y recursos estáticos

├── src/

│   ├── components/            # Navbar, formularios y componentes reutilizables

│   │   └── admin/             # Layout del panel de gestión

│   ├── context/               # Autenticación y carrito (Context API)

│   ├── data/                  # Regiones, comunas, entregas y otros datos estáticos

│   ├── pages/

│   │   ├── tienda/            # Catálogo, carrito, checkout, login, registro

│   │   ├── admin/             # Dashboard, productos y usuarios

│   │   └── boletas/           # Listados y detalles por rol

│   ├── services/              # Axios y llamadas a la API REST

│   ├── styles/                # Estilos y diseño responsivo

│   ├── test/                  # Pruebas Vitest/React Testing Library

│   └── utils/                 # Validaciones, formato y lógica auxiliar

├── eslint.config.js

├── vite.config.js

├── package.json

└── package-lock.json

```

**Sesiones:** `src/services/sessionStore.js` guarda temporalmente el JWT de acceso y datos mínimos de sesión en `localStorage` o `sessionStorage`, dependiendo de «recordar sesión». **No** almacena contraseñas ni refresh tokens; el refresh token lo gestiona el backend mediante cookie `HttpOnly`. La sesión almacenada en el navegador no es autoridad suficiente para acceder a operaciones restringidas.

## 10. Guía rápida de validación funcional
1. Iniciar MariaDB, Spring Boot y React.

2. Registrar una cuenta nueva y comprobar que existe en la tabla `usuarios`.

3. Iniciar sesión, recargar con F5 y comprobar que la sesión se renueva correctamente.

4. Comprar un producto como CLIENTE y confirmar el comprobante y la disminución de stock en MariaDB.

5. Como ADMINISTRADOR, crear, editar y eliminar un producto o usuario **de prueba**.

6. Como VENDEDOR, consultar boletas y productos, y comprobar que no tiene acceso a operaciones de edición.

7. Como CLIENTE, consultar `/mis-compras` e intentar abrir `/admin/boletas` para comprobar la restricción.

8. Ejecutar `lint`, `build`, Vitest y cobertura.

Usa cuentas y RUN **ficticios** para las demostraciones. Las cuentas de demostración no se crean automáticamente al iniciar React: deben existir previamente en la base de datos. **No publiques contraseñas de prueba, JWT ni capturas que expongan datos sensibles.**

## 11. Consideraciones y alcance
- Esta versión está orientada a **desarrollo académico local**. No incluye una pasarela bancaria funcional, un despliegue público endurecido ni garantías de producción.

- Las rutas sensibles deben seguir protegidas por Spring Security. Antes de publicar el proyecto en Internet, conviene revisar almacenamiento de tokens frente a XSS, CSRF en endpoints basados en cookies, CORS, HTTPS, configuración `Secure` de cookies y manejo de secretos.

- No se recomienda usar credenciales de base de datos privilegiadas en ambientes compartidos.

- Para trabajo colaborativo, desarrollar en ramas separadas, ejecutar pruebas y abrir un **Pull Request** antes de integrar cambios en `main`.

- Este README documenta el **frontend integrado**. Los scripts de carga inicial, el modelo relacional y los detalles de despliegue del backend deben consultarse en el repositorio y la documentación correspondiente.

**---**

**Level-Up Gamer · DSY1104 · Duoc UC**
