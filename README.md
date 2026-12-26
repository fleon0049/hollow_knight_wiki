# hollow_knight_wiki

## Levantar el proyecto

1. **Base de datos + backend (Docker)**, desde `back_de_HK\demo`:

   ```powershell
   docker compose up -d --build
   ```

   Usa las variables de `back_de_HK\demo\.env`: `POSTGRES_DB`, `POSTGRES_USER`,
   `POSTGRES_PASSWORD` y `JWT_SECRET`. `JWT_SECRET` es la clave con la que se firman los
   tokens y tiene que tener al menos 32 caracteres. Para generar una:
   `openssl rand -hex 32`. Sin ella el backend no arranca.

   El `--build` hace falta cada vez que cambia el código del backend (por ejemplo, después de
   un `git pull`). Sin él, Docker sigue usando la imagen anterior y el front puede recibir
   errores como "El cuerpo del request no es un JSON válido".

   Postgres queda en `localhost:5432` y la API en `http://localhost:8080`.

2. **Frontend (Vite)**, desde `front_de_HK\hollow-knight-app`:

   ```powershell
   npm install
   npm run dev
   ```

   Abrir `http://localhost:5173` (con `localhost`, no `127.0.0.1`: es el origen habilitado
   por CORS). Para apuntar a otro backend: `VITE_API_URL=http://host:puerto`.

## Login con JWT

- `POST /api/auth/register` y `POST /api/auth/login` (públicos) reciben
  `{ "usuario": "...", "password": "..." }` y devuelven `{ token, usuario, expiraEn }`.
- El resto de `/api/**` exige el header `Authorization: Bearer <token>`. Sin token o con uno
  vencido o inválido responde `401`, y el front vuelve a la pantalla de login.
- El token es un JWT HS256 que dura 1 hora (`JWT_EXPIRATION_MS`). Lo valida Spring Security
  (`oauth2ResourceServer().jwt()`) en `SecurityConfig`, y lo emite `JwtService`.
- Las contraseñas se guardan con BCrypt (tabla `usuarios`).

## Equipos Pokémon

Todos requieren JWT. El entrenador sale del token, así que cada uno solo ve y borra sus equipos.

| Método | Ruta                 | Body                                          |
|--------|----------------------|-----------------------------------------------|
| GET    | `/api/equipos`       | –                                             |
| POST   | `/api/equipos`       | `{ "nombre": "Kanto", "pokemones": [{ "nombre": "pikachu", "moves": ["thunderbolt"], "objeto": "leftovers" }] }` (1 a 6, sin repetir) |
| PUT    | `/api/equipos/{id}/pokemones/{posicion}` | `{ "moves": ["thunderbolt", "surf"], "objeto": null }` (la posición empieza en 0) |
| DELETE | `/api/equipos/{id}`  | –                                             |

`moves` acepta hasta 4 movimientos sin repetir y `objeto` puede ser `null`; los dos usan los nombres
de la PokeAPI.

Al crear un equipo, el backend valida cada Pokémon contra la PokeAPI y guarda su sprite y su
tipo principal.

## Backend sin Docker

The backend uses Java 21. Install a JDK 21 distribution and configure
`JAVA_HOME` to its installation directory before running Gradle:

```powershell
$env:JAVA_HOME = "C:\Program Files\Eclipse Adoptium\jdk-21.0.13.9-hotspot"
$env:JWT_SECRET = "<clave de al menos 32 caracteres>"
.\back_de_HK\demo\gradlew.bat -p .\back_de_HK\demo bootRun
```
