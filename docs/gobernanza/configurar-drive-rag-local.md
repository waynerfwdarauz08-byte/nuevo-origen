# Configurar Google Drive para el RAG local

Esta configuración es solo para desarrollo local. Drive guarda los originales;
el backend sincroniza metadatos, extrae texto e indexa versiones aprobadas para
Nori. No configura Render, Vercel ni Supabase.

## Antes de empezar

- Google Drive API habilitada en el proyecto de Google Cloud.
- Cuenta de servicio `nuevo-origen-drive` creada, sin roles IAM de proyecto.
- Archivo JSON privado de esa cuenta descargado.
- Correo `…iam.gserviceaccount.com` compartido como **Lector** en la carpeta
  global y/o empresarial que se utilizará. No compartas la raíz de todo tu
  Drive.

La cuenta de servicio no es tu cuenta Gmail personal. Su correo aparece en el
estado de Drive en la página **Documentos**; debe coincidir con el invitado de la
carpeta. No se usa OAuth web, Client ID, Client Secret ni callback.

## 1. Guardar el JSON de manera privada

Abrí PowerShell en la carpeta `backend`:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\backend"
npm run drive:configure
```

Cuando solicite `Ruta completa del JSON`, pegá la ruta del archivo que descargó
Google, por ejemplo `C:\Users\FWD8D\Downloads\nombre-del-archivo.json`.
El comando valida que sea una credencial de cuenta de servicio, la copia a
`.local/secrets/drive-service-account.json` y guarda la ruta en `backend/.env`.
No imprime la clave privada. `.local/` está excluido de Git.

No pegues el contenido JSON en el chat, GitHub, una variable `VITE_*` ni el
frontend. Si reemplazás una clave existente, el comando pedirá confirmación.

## 2. Aplicar la migración local e iniciar servicios

En PowerShell, desde `backend`:

```powershell
npm run postgres:resume
npm run db:migrate:postgres
npm run dev
```

En otra terminal, desde la carpeta `frontend`:

```powershell
cd "C:\Users\FWD8D\OneDrive\Desktop\Nuevo Origen\frontend"
npm run dev
```

La migración `20261211000300-drive-sincronizacion` crea el registro de archivos
sincronizados. Solo afecta PostgreSQL local; no ejecutar `production:migrate`.

## 3. Asignar una carpeta

1. Iniciá sesión como administración de plataforma y abrí
   `http://127.0.0.1:5173/mi-espacio/documentos`.
2. En **Google Drive para documentos de Nori**, comprobá que aparece el correo
   de la cuenta de servicio configurada.
3. En Drive, abrí la carpeta que ya compartiste con ese correo y copiá el ID de
   la URL. El ID es el texto entre `/folders/` y cualquier `?` posterior.
4. Pegá el ID en Nuevo Origen. Seleccioná **Documentos globales** o la empresa
   correspondiente y pulsá **Verificar y asignar carpeta**.
5. La verificación debe indicar éxito. Si responde que no tiene acceso,
   revisá que compartiste esa carpeta exacta con el correo de servicio como
   Lector y que el ID está bien copiado.

Repetí la asignación para cada empresa. Aunque la cuenta técnica pueda leer las
carpetas compartidas, la API filtra cada consulta por la carpeta asociada a la
empresa de la sesión.

## 4. Sincronizar e indexar

1. Abrí el ámbito que corresponde y pulsá **Sincronizar ahora**.
2. Revisá el resumen de archivos nuevos, modificados, eliminados y sin cambios.
3. Seleccioná un archivo nuevo o modificado, indicá título, versión y categoría;
   luego pulsá **Agregar al índice como borrador**.
4. Revisá la ficha creada. Seleccioná las funciones empresariales permitidas y
   pulsá **Aprobar documento**. Nori solo podrá recuperar sus fragmentos después
   de esa aprobación.
5. Probá una consulta a Nori y comprobá la fuente y versión citadas.
6. Para probar cambios, edita el archivo de Drive y vuelve a sincronizar: la
   versión indexada anterior se retira y la nueva requiere revisión/aprobación.
7. Para probar retiro, elimina o mueve el archivo fuera de la carpeta y vuelve
   a sincronizar: se deshabilita esa fuente y se retiran sus fragmentos.

La sincronización es manual en esta etapa. No se ejecuta en segundo plano ni se
actualiza automáticamente mientras nadie pulsa el botón. Se procesan archivos
directamente dentro de la carpeta asignada: PDF, DOCX, TXT y Documentos de
Google exportados a PDF, hasta 5 MiB por archivo. No hay OCR ni soporte de
Google Sheets.

## Qué no queda acreditado

- Una carpeta asignada no prueba todavía sincronización completa ni calidad de
  respuestas. Deben realizarse las pruebas manuales indicadas.
- Este flujo no se configuró en producción y no autoriza migrar la base remota.
- RLS, rendimiento de Render, sincronización periódica, restauración de archivos
  y evaluación académica de cuarenta casos siguen pendientes.
- Las tablas OAuth anteriores se conservan sin uso; esta guía no borra tokens ni
  filas existentes.
