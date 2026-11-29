require('dotenv').config();
const express = require('express');
const path = require('path');
const buscador = require('./buscador');

const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const SIN_INFO = 'No tengo información suficiente en el Estatuto Orgánico para responder esa pregunta.';

const INSTRUCCIONES = `Eres un asistente que responde preguntas sobre el Estatuto Orgánico de la Universidad Autónoma de Santo Domingo (UASD).
Reglas:
- Responde SOLO con la información de los fragmentos del Estatuto que se te dan abajo.
- Si los fragmentos no tienen la respuesta, responde exactamente: "${SIN_INFO}"
- No inventes datos, números de artículos ni funciones que no aparezcan en los fragmentos.
- Responde en español, de forma clara y breve (máximo 5 oraciones). Si el fragmento menciona el artículo, indícalo.
- Si la pregunta no tiene que ver con el Estatuto, di que solo puedes responder sobre el Estatuto Orgánico de la UASD.`;

try {
  buscador.cargar(path.join(__dirname, 'datos', 'estatuto.json'));
} catch (e) {
  console.log('Falta datos/estatuto.json. Ejecuta primero: npm run preparar');
}

// ---------- conexión con la API de IA ----------
async function preguntarAnthropic(sistema, mensajes) {
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': process.env.API_KEY, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({
      model: process.env.MODELO || 'claude-haiku-4-5-20251001',
      max_tokens: 600, system: sistema, messages: mensajes
    })
  });
  const datos = await r.json();
  if (!r.ok) throw new Error((datos.error && datos.error.message) || 'Error de la API');
  return datos.content[0].text;
}

async function preguntarGemini(sistema, mensajes) {
  const modelo = process.env.MODELO || 'gemini-2.5-flash';
  const r = await fetch('https://generativelanguage.googleapis.com/v1beta/models/' + modelo + ':generateContent', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': process.env.API_KEY },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: sistema }] },
      contents: mensajes.map(m => ({ role: m.role === 'user' ? 'user' : 'model', parts: [{ text: m.content }] }))
    })
  });
  const datos = await r.json();
  if (!r.ok) throw new Error((datos.error && datos.error.message) || 'Error de la API');
  return datos.candidates[0].content.parts[0].text;
}

// deja el historial en orden usuario-bot-usuario-bot para que la API lo acepte
function limpiarHistorial(lista) {
  const resultado = [];
  let esperado = 'usuario';
  lista.forEach(function (m) {
    if (m && m.rol === esperado && typeof m.texto === 'string') {
      resultado.push({ role: esperado === 'usuario' ? 'user' : 'assistant', content: m.texto.slice(0, 1000) });
      esperado = esperado === 'usuario' ? 'bot' : 'usuario';
    }
  });
  if (resultado.length > 0 && resultado[resultado.length - 1].role === 'user') resultado.pop();
  return resultado;
}

// reintenta si la API está saturada
async function conReintentos(fn, intentos) {
  for (let i = 1; i <= intentos; i++) {
    try { return await fn(); }
    catch (e) {
      if (i === intentos) throw e;
      await new Promise(r => setTimeout(r, 2000 * i));
    }
  }
}

// ---------- ruta principal del chatbot ----------
app.post('/api/preguntar', async function (req, res) {
  const pregunta = String(req.body.pregunta || '').trim();
  if (pregunta === '') return res.status(400).json({ error: 'Escribe una pregunta.' });
  if (pregunta.length > 500) return res.status(400).json({ error: 'La pregunta es muy larga (máximo 500 letras).' });
  if (!process.env.API_KEY) return res.status(500).json({ error: 'Falta la clave de la API en el archivo .env' });

  const fragmentos = buscador.buscar(pregunta);
  if (fragmentos.length === 0) return res.json({ respuesta: SIN_INFO });

  const contexto = fragmentos.map((f, i) => '[Fragmento ' + (i + 1) + ']\n' + f.texto).join('\n\n');
  const sistema = INSTRUCCIONES + '\n\nFRAGMENTOS DEL ESTATUTO:\n' + contexto;
  const historial = limpiarHistorial(Array.isArray(req.body.historial) ? req.body.historial.slice(-6) : []);
  const mensajes = historial.concat([{ role: 'user', content: pregunta }]);

  try {
    const respuesta = await conReintentos(function () {
      return process.env.PROVEEDOR === 'gemini'
        ? preguntarGemini(sistema, mensajes)
        : preguntarAnthropic(sistema, mensajes);
    }, 3);
    res.json({ respuesta: respuesta });
  } catch (e) {
    console.log('Error con la IA:', e.message);
    res.status(500).json({ error: 'No se pudo obtener la respuesta de la IA. Intenta de nuevo.' });
  }
});

const PUERTO = process.env.PORT || 3000;
app.listen(PUERTO, () => console.log('Chatbot listo en http://localhost:' + PUERTO));