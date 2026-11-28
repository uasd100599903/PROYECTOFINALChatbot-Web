# Chatbot web inteligente del Estatuto Orgánico de la UASD

Nombre: Jordany Sosa | Matrícula: 100599903 | Sección: INF5170-1
Asignatura: Laboratorio de Lenguaje de Programación III - Web | Proyecto final

## Documento técnico

### Tecnologías utilizadas
- Frontend: HTML5, CSS3 y JavaScript (sin librerías).
- Backend: Node.js con Express.
- Lectura del PDF: `pdf-parse`.
- Inteligencia artificial: API de Claude (Anthropic) o de Gemini (Google), se escoge en el archivo `.env`.
- Configuración: `dotenv` para guardar la clave de la API fuera del código.

### Arquitectura del sistema
```
Navegador (public/)  --->  Servidor Express (servidor.js)  --->  API de IA
  chat.js, HTML, CSS         |                                   (Claude o Gemini)
                             +--> buscador.js --> datos/estatuto.json
```
- `preparar.js`: descarga el PDF del Estatuto, extrae el texto y lo divide en fragmentos (por artículos). Se ejecuta una sola vez y crea `datos/estatuto.json`.
- `buscador.js`: busca los fragmentos del Estatuto más parecidos a la pregunta.
- `servidor.js`: recibe la pregunta, llama al buscador, se conecta con la IA y devuelve la respuesta.
- `public/`: la interfaz del chat (`index.html`, `estilos.css`, `chat.js`, `preguntas.js`).

### Cómo se integró la inteligencia artificial
Se usa la técnica **RAG** (generación con recuperación de información):
1. La pregunta del usuario se procesa en lenguaje natural: se quitan acentos y palabras vacías y se busca por la raíz de las palabras.
2. El buscador calcula un puntaje para cada fragmento y se escogen los 5 más relacionados.
3. Esos fragmentos se mandan a la IA junto con la pregunta y el historial reciente.
4. Las instrucciones del sistema obligan a la IA a responder **solo** con esos fragmentos, en español y de forma breve.
5. La IA interpreta los fragmentos y genera la respuesta.

### Funcionamiento del chatbot
- El usuario escribe una pregunta o pulsa una de las 35 preguntas sugeridas.
- Se pueden hacer varias preguntas seguidas y el chatbot recuerda las últimas.
- El historial se guarda en el navegador y se puede borrar con el botón "Borrar conversación".
- Si ningún fragmento se relaciona con la pregunta, el servidor responde sin llamar a la IA: "No tengo información suficiente en el Estatuto Orgánico...".
- Manejo de errores: pregunta vacía o muy larga, falta de la clave de la API, fallo de la API o del servidor. Siempre se muestra un mensaje en el chat.
- La interfaz es responsive (computadora, tableta y teléfono).

### Uso del Estatuto Orgánico como fuente de información
El texto sale directamente del PDF oficial:
https://postgrado.uasd.edu.do/wp-content/uploads/2024/06/ESTATUTO-ORGANICO-UASD.pdf
Para evitar respuestas inventadas, la IA solo recibe fragmentos del Estatuto y tiene la orden de decir que no tiene información si la respuesta no está en ellos.

## Cómo ejecutarlo
1. Instalar Node.js 18 o superior.
2. En la carpeta del proyecto:
```
npm install
npm run preparar
```
3. Copiar `.env.example` como `.env` y poner la clave de la API (Anthropic: https://console.anthropic.com | Gemini: https://aistudio.google.com). Para Gemini poner `PROVEEDOR=gemini`.
4. Iniciar:
```
npm start
```
5. Abrir http://localhost:3000

## Estructura de carpetas
```
chatbot_estatuto/
  servidor.js   buscador.js   preparar.js
  datos/estatuto.json (se crea con npm run preparar)
  public/  index.html  estilos.css  chat.js  preguntas.js
  package.json  .env.example  README.md
```

## Uso de IA en el desarrollo
Usé Claude como apoyo para planear la arquitectura, escribir el código y revisar errores. Después lo revisé y lo adapté al proyecto.
