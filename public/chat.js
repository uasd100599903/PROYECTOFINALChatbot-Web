const chat = document.getElementById('chat');
const campo = document.getElementById('pregunta');
const boton = document.getElementById('enviar');
let historial = [];   // lista de { rol: 'usuario' | 'bot', texto }

// dibuja un mensaje en el chat (textContent para que no se pueda meter código HTML)
function mostrarMensaje(rol, texto, esError) {
  const caja = document.createElement('div');
  caja.className = 'mensaje ' + rol + (esError ? ' error' : '');
  caja.textContent = texto;
  chat.appendChild(caja);
  chat.scrollTop = chat.scrollHeight;
  return caja;
}

function guardarHistorial() {
  try { localStorage.setItem('historial_chat', JSON.stringify(historial)); } catch (e) { }
}

function cargarHistorial() {
  try { historial = JSON.parse(localStorage.getItem('historial_chat')) || []; } catch (e) { historial = []; }
  if (historial.length === 0) {
    mostrarMensaje('bot', 'Hola, soy el asistente del Estatuto Orgánico de la UASD. Escribe una pregunta o escoge una de las sugeridas.');
  }
  historial.forEach(m => mostrarMensaje(m.rol, m.texto));
}

// envía la pregunta al servidor y muestra la respuesta
async function enviarPregunta(texto) {
  texto = texto.trim();
  if (texto === '') return;

  mostrarMensaje('usuario', texto);
  campo.value = '';
  boton.disabled = true;
  const espera = mostrarMensaje('bot', 'Buscando en el Estatuto...');

  try {
    const respuesta = await fetch('/api/preguntar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ pregunta: texto, historial: historial })
    });
    const datos = await respuesta.json();

    if (!respuesta.ok) {
      espera.textContent = datos.error || 'Ocurrió un error.';
      espera.classList.add('error');
    } else {
      espera.textContent = datos.respuesta;
      historial.push({ rol: 'usuario', texto: texto });
      historial.push({ rol: 'bot', texto: datos.respuesta });
      historial = historial.slice(-20);
      guardarHistorial();
    }
  } catch (e) {
    espera.textContent = 'No se pudo conectar con el servidor.';
    espera.classList.add('error');
  }
  boton.disabled = false;
  campo.focus();
  chat.scrollTop = chat.scrollHeight;
}

// botones de preguntas sugeridas
const contenedor = document.getElementById('sugerencias');
PREGUNTAS.forEach(function (p) {
  const b = document.createElement('button');
  b.type = 'button';
  b.className = 'sugerencia';
  b.textContent = p;
  b.onclick = () => enviarPregunta(p);
  contenedor.appendChild(b);
});

document.getElementById('formulario').onsubmit = function (e) {
  e.preventDefault();
  enviarPregunta(campo.value);
};

document.getElementById('limpiar').onclick = function () {
  historial = [];
  guardarHistorial();
  chat.innerHTML = '';
  cargarHistorial();
};

cargarHistorial();
