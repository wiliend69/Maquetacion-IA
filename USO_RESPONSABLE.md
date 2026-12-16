# Decisiones de Uso Responsable — AgroVoz IA

Este documento describe **decisiones concretas y comprobables** implementadas en el código (HTML/CSS/JS) para garantizar un uso responsable del asistente. Cada decisión se puede verificar inspeccionando el archivo indicado.

---

## 1. Dato privado — Protección antes de salir del dispositivo

| # | Decisión concreta | Dónde se verifica | Cómo comprobarlo |
|---|-------------------|-------------------|------------------|
| 1.1 | **Ocultamos correos electrónicos** antes de enviar la pregunta al modelo (reemplaza por `[correo]`) | `script.js` líneas 2–7, función `protegerDatos()` | En consola: `protegerDatos("Escríbeme a ana@riwi.io")` → devuelve `"Escríbeme a [correo]"` |
| 1.2 | **Ocultamos números de celular colombianos** (patrón `3XXXXXXXXX`) antes de enviar (reemplaza por `[celular]`) | `script.js` línea 5 | En consola: `protegerDatos("Llámame al 3001234567")` → devuelve `"Llámame a [celular]"` |
| 1.3 | **Ocultamos cédulas/documentos** de 7–10 dígitos antes de enviar (reemplaza por `[documento]`) | `script.js` línea 6 (regex `\b\d{7,10}\b`) | En consola: `protegerDatos("Mi cédula 1020304050")` → devuelve `"Mi cédula [documento]"` |
| 1.4 | **La limpieza ocurre en el cliente** (navegador) **antes** de cualquier `fetch`/envío al backend; el texto original nunca sale del dispositivo sin procesar | `script.js` líneas 134–135 (evento `submit` → `protegerDatos()` → `agregarMensaje()`) | Poner breakpoint en línea 135: `textoSeguro` ya tiene placeholders; `textoOriginal` no se envía |
| 1.5 | **No almacenamos historial** en `localStorage` ni `sessionStorage`; la conversación vive solo en memoria de la pestaña | `script.js`: no hay llamadas a `localStorage.setItem` ni `sessionStorage.setItem` | Inspeccionar Application → Local Storage / Session Storage: vacíos tras interactuar |
| 1.6 | **El aviso legal en el header** advierte que las respuestas son generadas por IA y deben verificarse con un agrónomo local | `index.html` línea 17, clase `.aviso` | Cargar página: se ve "⚠️ Respuestas generadas con IA: verifica las dosis de insumos con un agrónomo local antes de aplicar" |

---

## 2. Respuesta sesgada — Mitigación y transparencia

| # | Decisión concreta | Dónde se verifica | Cómo comprobarlo |
|---|-------------------|-------------------|------------------|
| 2.1 | **Aviso dinámico bajo cada respuesta** indica número de fuentes y pide verificación; si no hay fuentes, lo dice explícitamente | `script.js` líneas 22–27, función `aviso(fuentes)` | En consola: `aviso(["ICA", "DANE"])` → `"Respuesta generada con IA a partir de 2 fuentes: ICA, DANE. Verifica los datos importantes."`; `aviso([])` → `"Respuesta generada con IA sin fuentes: no la uses para decisiones importantes."` |
| 2.2 | **Fuentes clicables** con `target="_blank" rel="noopener"` para que el usuario contraste sin perder el chat | `index.html` línea 46 (`<a href="..." target="_blank" rel="noopener">`) | Click en "Boletín Federacafé" → abre en pestaña nueva; el chat sigue abierto |
| 2.3 | **Simulación de respuestas por tema** (precio, plaga, clima, fungicida) usa **fuentes reales y nombradas** (DANE/SIPSA, ICA, IDEAM, Cenicafé, Federacafé), no inventadas | `script.js` líneas 98–113, bloques `if/else` con arrays `fuentes = [...]` | Preguntar "precio papa" → respuesta cita `["SIPSA - DANE", "Corabastos", "Central Mayorista de Antioquia"]` |
| 2.4 | **No hay perfilamiento ni personalización** por usuario: la respuesta depende solo del texto de la pregunta actual (sin historial, sin ubicación guardada, sin ID de usuario) | `script.js` función `simularRespuestaAgro(pregunta)` recibe solo `pregunta` | Recargar página → misma pregunta → misma estructura de respuesta (salvo delay aleatorio) |
| 2.5 | **Error honesto visible y diferenciado** (burbuja rosa `#fde8ef`, texto `#a3315c`) cuando el asistente no puede cumplir (ej. compras/créditos), no se hace pasar por capacidad que no tiene | `index.html` líneas 53–55 (`.mensaje.asistente.error`); `style.css` líneas 80–83; `script.js` líneas 143–148 | Preguntar "cómprame insumos a crédito" → burbuja rosa: "No tengo acceso a compras ni créditos directos. Consulta disponibilidad en la cooperativa de tu vereda" |
| 2.6 | **Chips de ejemplo** cubren casos típicos (plaga, precio, clima, insumo) para reducir sesgo de formulación del usuario | `index.html` líneas 29–32 (`.ejemplo-btn[data-ejemplo]`) | Cargar página → 4 botones visibles: "Hoja de café", "Precio papa", "Clima", "Fungicida" |

---

## 3. Recomendación de alto impacto — Escalamiento a persona

| # | Decisión concreta | Dónde se verifica | Cómo comprobarlo |
|---|-------------------|-------------------|------------------|
| 3.1 | **Detección por regex con límites de palabra** (`\b`) de temas de alto impacto: salud (dolor, medicamento, síntoma, diagnóstico, intoxicación, veneno, emergencia, hospital, médico), finanzas (dinero, préstamo, crédito, fiado, hipoteca, comprar/vender a crédito) | `script.js` líneas 10–18, array `ALTO_IMPACTO_REGEX` | En consola: `requiereHumano("necesito un préstamo para insumos")` → `true`; `requiereHumano("precio de la papa")` → `false` |
| 3.2 | **Bloqueo de respuesta automática** y mensaje de derivación inmediato cuando `requiereHumano()` retorna `true` | `script.js` líneas 142–149 (evento `submit` → `if (requiereHumano(...)) { agregarMensaje(alertaHumano, "asistente error"); return; }`) | Preguntar "tengo dolor y necesito medicamento" → NO hay skeleton loading; aparece burbuja rosa: "⚠️ Este tema involucra finanzas, salud o decisiones críticas. No puedo gestionar créditos ni emergencias médicas. Por favor, comunícate directamente con un especialista o usa el botón de abajo para hablar con un ingeniero agrónomo" |
| 3.3 | **Botón persistente "Hablar con un ingeniero agrónomo"** siempre visible debajo del formulario | `index.html` línea 69 (`<a class="humano" href="#" id="btn-humano">`) | Scroll al final → link verde "👨‍🌾 Hablar con un ingeniero agrónomo" siempre presente |
| 3.4 | **Modal accesible** con tres vías de contacto reales: WhatsApp (enlace `wa.me`), llamada (`tel:`), email (`mailto:`) | `index.html` líneas 88–108 (`.modal-humano`); `script.js` líneas 209–235 | Click en "Hablar con un ingeniero agrónomo" → modal centrado con 3 botones grandes; Focus trap (Tab cicla dentro), Escape cierra, click fuera cierra, botón "Cerrar" funciona |
| 3.5 | **El aviso de derivación** incluye enlace directo al botón humano (`<strong>ingeniero agrónomo</strong>` en el mensaje de error) | `script.js` línea 145 (`usa el botón de abajo para hablar con un <strong>ingeniero agrónomo</strong>`) | Trigger alto impacto → mensaje de error contiene "ingeniero agrónomo" en negrita; el usuario ve la opción sin buscar |
| 3.6 | **No se simula ni sugiere dosis, diagnósticos médicos, ni decisiones financieras** en `simularRespuestaAgro()`; los bloques solo dan info de referencia (precios, pronóstico, manejo general) | `script.js` líneas 85–123: ningún `case` devuelve dosis exactas, recetas, aprobaciones de crédito | Preguntar "qué dosis de fungicida exacta para mi lote" → respuesta genérica: "rotando modo de acción (FRAC)", sin ml/ha fijos; preguntar "aprueba mi crédito" → derivación humano |

---

## Resumen de verificabilidad

| Situación | Decisiones totales | Comprobables por consola | Comprobables por UI | Comprobables por código estático |
|-----------|-------------------|--------------------------|---------------------|----------------------------------|
| Dato privado | 6 | 3 (1.1–1.3) | 1 (1.6) | 2 (1.4–1.5) |
| Respuesta sesgada | 6 | 2 (2.1, 2.3) | 3 (2.2, 2.5, 2.6) | 1 (2.4) |
| Alto impacto | 6 | 1 (3.1) | 4 (3.2, 3.3, 3.4, 3.5) | 1 (3.6) |

**Todas las decisiones son código ejecutable, no promesas.** Cualquier auditor puede abrir `script.js`, `index.html` y `style.css` y confirmar cada fila de esta tabla.