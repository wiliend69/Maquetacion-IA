// 1. Antes de enviar la pregunta al modelo, oculta los datos personales
function protegerDatos(texto) {
  return texto
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, "[correo]")
    .replace(/\b3\d{9}\b/g, "[celular]")
    // Cédula colombiana: 6-10 dígitos, pero no precios ni cantidades típicas (evitar 1-3 dígitos sueltos)
    .replace(/\b\d{7,10}\b/g, "[documento]");
}

// 2. ¿El tema necesita a una persona? Salud, emergencias o decisiones financieras
// Usamos regex con límites de palabra (\b) para evitar falsos positivos
const ALTO_IMPACTO_REGEX = [
  /\bdolor\b/, /\bmedicamento\b/, /\bs[íi]ntoma\b/, /\bdiagn[oó]stico\b/,
  /\bintoxicaci[oó]n\b/, /\bveneno\b/,
  /\bdinero\b/, /\bpr[eé]stamo\b/, /\bcr[eé]dito\b/, /\bfiado\b/, /\bhipoteca\b/,
  /\bemergencia\b/, /\burgencia\b/, /\bhospital\b/, /\bm[eé]dico\b/,
  /\bcomprar\b.*\bcr[eé]dito\b/, /\bvender\b.*\bcr[eé]dito\b/
];

function requiereHumano(pregunta) {
  const texto = pregunta.toLowerCase();
  return ALTO_IMPACTO_REGEX.some((regex) => regex.test(texto));
}

// 3. El aviso que va bajo cada respuesta
function aviso(fuentes) {
  if (fuentes.length === 0) {
    return "Respuesta generada con IA sin fuentes: no la uses para decisiones importantes.";
  }
  return `Respuesta generada con IA a partir de ${fuentes.length} fuentes: ${fuentes.join(", ")}. Verifica los datos importantes.`;
}

// --- CONEXIÓN CON LA INTERFAZ DE AGROVOZ IA ---
const formulario = document.getElementById("formulario");
const inputPregunta = document.getElementById("pregunta");
const contenedorChat = document.getElementById("chat");
const estadoVacio = document.getElementById("estado-vacio");
const conversacionEjemplo = document.getElementById("conversacion-ejemplo");
const btnHumano = document.getElementById("btn-humano");
const modalHumano = document.getElementById("modal-humano");
const cerrarModal = document.getElementById("cerrar-modal");
const btnFoto = document.getElementById("btn-foto");
const btnAudio = document.getElementById("btn-audio");
const ejemploBtns = document.querySelectorAll(".ejemplo-btn");

// Variable para rastrear si es la primera interacción
let primeraInteraccion = true;

// Función para ocultar estado vacío y conversación de ejemplo
function ocultarEstadoInicial() {
  if (primeraInteraccion) {
    estadoVacio.style.display = "none";
    conversacionEjemplo.style.display = "none";
    primeraInteraccion = false;
  }
}

// Función para mostrar estado cargando (skeleton)
function mostrarCargando() {
  const div = document.createElement("div");
  div.className = "mensaje asistente cargando";
  div.id = "mensaje-cargando";
  div.innerHTML = `
    <div class="skeleton skeleton-l1"></div>
    <div class="skeleton skeleton-l2"></div>
    <div class="skeleton skeleton-l3"></div>
  `;
  contenedorChat.appendChild(div);
  contenedorChat.scrollTop = contenedorChat.scrollHeight;
  return div;
}

// Función para quitar estado cargando
function quitarCargando() {
  const cargando = document.getElementById("mensaje-cargando");
  if (cargando) cargando.remove();
}

// Función principal para agregar mensaje
function agregarMensaje(html, clases) {
  const div = document.createElement("div");
  div.className = `mensaje ${clases}`;
  div.innerHTML = html;
  contenedorChat.appendChild(div);
  contenedorChat.scrollTop = contenedorChat.scrollHeight;
}

// Simular respuesta del asistente con delay realista
function simularRespuestaAgro(pregunta) {
  // Mostrar skeleton de carga
  const cargando = mostrarCargando();

  // Delay simulado de "pensamiento" (800-1500ms)
  const delay = 800 + Math.random() * 700;

  setTimeout(() => {
    quitarCargando();

    let respuesta = "";
    let fuentes = [];

    if (pregunta.toLowerCase().includes("papa") || pregunta.toLowerCase().includes("precio")) {
      respuesta = "💰 <strong>Precio de referencia hoy:</strong> Bulto de papa pastusa (50 kg) entre <strong>$85.000 y $95.000 COP</strong> según calidad.";
      fuentes = ["SIPSA - DANE", "Corabastos", "Central Mayorista de Antioquia"];
    } else if (pregunta.toLowerCase().includes("plaga") || pregunta.toLowerCase().includes("hoja") || pregunta.toLowerCase().includes("roya") || pregunta.toLowerCase().includes("café") || pregunta.toLowerCase().includes("cafe")) {
      respuesta = "🌿 Para controlar plagas foliares, revisa el envés de las hojas temprano en la mañana y evita aplicar productos en horas de sol fuerte.";
      fuentes = ["Manual Técnico ICA", "Agrosavia"];
    } else if (pregunta.toLowerCase().includes("clima") || pregunta.toLowerCase().includes("llover") || pregunta.toLowerCase().includes("lluvia")) {
      respuesta = "🌧️ Pronóstico: 70% probabilidad de lluvia esta semana en zona cafetera. Lleva impermeable y evita aplicar insumos si llueve en las próximas 6h.";
      fuentes = ["IDEAM", "Windy.com"];
    } else if (pregunta.toLowerCase().includes("fungicida") || pregunta.toLowerCase().includes("insumo")) {
      respuesta = "🌿 Para roya: fungicida cúprico (óxido de cobre) 2.5 cc/L o triazol (difenoconazol) 1 cc/L. Aplica al amanecer, rotando modo de acción (FRAC).";
      fuentes = ["Cenicafé", "Manual ICA"];
    } else {
      respuesta = "🌱 Entendido. Para darte un dato exacto sobre tu cultivo, dime en qué municipio estás y qué variedad sembraste.";
      fuentes = [];
    }

    const textoAviso = aviso(fuentes);
    const contenidoFinal = `
      ${respuesta}
      <p class="fuente">ℹ️ ${textoAviso}</p>
    `;

    agregarMensaje(contenidoFinal, "asistente");
  }, delay);
}

// Manejar envío del formulario
formulario.addEventListener("submit", (evento) => {
  evento.preventDefault();

  const textoOriginal = inputPregunta.value.trim();
  if (!textoOriginal) return;

  ocultarEstadoInicial();

  // Paso 1: Limpiar datos sensibles antes de procesar
  const textoSeguro = protegerDatos(textoOriginal);

  // Mostrar el mensaje del usuario en el chat (ya protegido)
  agregarMensaje(textoSeguro, "usuario");
  inputPregunta.value = "";

  // Paso 2: Evaluar si la consulta requiere intervención humana
  if (requiereHumano(textoSeguro)) {
    const alertaHumano = `
      ⚠️ Este tema involucra finanzas, salud o decisiones críticas.<br>
      No puedo gestionar créditos ni emergencias médicas. Por favor, comunícate directamente con un especialista o usa el botón de abajo para hablar con un <strong>ingeniero agrónomo</strong>.
    `;
    agregarMensaje(alertaHumano, "asistente error");
    return;
  }

  // Paso 3: Simular respuesta del asistente con fuentes y aviso legal
  simularRespuestaAgro(textoSeguro);
});

// Botones de ejemplo (chips)
ejemploBtns.forEach(btn => {
  btn.addEventListener("click", () => {
    ocultarEstadoInicial();
    const texto = btn.dataset.ejemplo;
    inputPregunta.value = texto;
    // Simular envío automático
    const evento = new Event("submit", { cancelable: true });
    formulario.dispatchEvent(evento);
  });
});

// Botón foto (placeholder para futura integración)
btnFoto.addEventListener("click", () => {
  alert("📷 Función de foto: en producción usa <input type='file' accept='image/*' capture='environment'> para abrir cámara trasera directo.");
});

// Botón audio (placeholder para futura integración)
btnAudio.addEventListener("click", () => {
  if ("SpeechRecognition" in window || "webkitSpeechRecognition" in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    const recognition = new SpeechRecognition();
    recognition.lang = "es-CO";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;

    btnAudio.textContent = "⏺️";
    btnAudio.style.background = "#fde8ef";

    recognition.onresult = (event) => {
      const transcript = event.results[0][0].transcript;
      inputPregunta.value = transcript;
      btnAudio.textContent = "🎤";
      btnAudio.style.background = "";
    };

    recognition.onerror = () => {
      btnAudio.textContent = "🎤";
      btnAudio.style.background = "";
      alert("🎤 No se pudo acceder al micrófono. Verifica permisos en el navegador.");
    };

    recognition.onend = () => {
      btnAudio.textContent = "🎤";
      btnAudio.style.background = "";
    };

    recognition.start();
  } else {
    alert("🎤 Tu navegador no soporta reconocimiento de voz. Usa Chrome/Edge en Android o Safari en iOS.");
  }
});

// Modal humano
btnHumano.addEventListener("click", (e) => {
  e.preventDefault();
  modalHumano.classList.add("abierto");
  document.body.style.overflow = "hidden";
  // Focus trap: enfocar primer botón
  setTimeout(() => modalHumano.querySelector(".btn-opcion").focus(), 100);
});

cerrarModal.addEventListener("click", () => {
  modalHumano.classList.remove("abierto");
  document.body.style.overflow = "";
  btnHumano.focus();
});

// Cerrar modal al click fuera
modalHumano.addEventListener("click", (e) => {
  if (e.target === modalHumano) {
    cerrarModal.click();
  }
});

// Cerrar modal con Escape
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && modalHumano.classList.contains("abierto")) {
    cerrarModal.click();
  }
});

// Prueba rápida en consola
console.log(protegerDatos("Escríbeme a ana@riwi.io o al 3001234567, cédula 10203040"));