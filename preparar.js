// Descarga el PDF del Estatuto, saca el texto y lo divide en fragmentos.
// Resultado: datos/estatuto.json
const fs = require('fs');
const pdf = require('pdf-parse');

const URL_ESTATUTO = 'https://postgrado.uasd.edu.do/wp-content/uploads/2024/06/ESTATUTO-ORGANICO-UASD.pdf';
const MAXIMO = 1200; // letras por fragmento

async function main() {
  console.log('Descargando el Estatuto...');
  const respuesta = await fetch(URL_ESTATUTO);
  if (!respuesta.ok) throw new Error('No se pudo descargar el PDF: ' + respuesta.status);
  const archivo = Buffer.from(await respuesta.arrayBuffer());

  const datos = await pdf(archivo);
  const texto = datos.text.replace(/\s+/g, ' ').trim();

  // primero se separa por artículos y luego se cortan los pedazos muy largos
  const partes = texto.split(/(?=\bArt[íi]culo\s+\d+)/);
  const fragmentos = [];
  partes.forEach(function (parte) {
    let resto = parte.trim();
    while (resto.length > MAXIMO) {
      let corte = resto.lastIndexOf('. ', MAXIMO);
      if (corte < 300) corte = MAXIMO;
      fragmentos.push(resto.slice(0, corte + 1).trim());
      resto = resto.slice(corte + 1).trim();
    }
    if (resto.length > 40) fragmentos.push(resto);
  });

  const salida = fragmentos.map((t, i) => ({ id: i + 1, texto: t }));
  fs.mkdirSync('datos', { recursive: true });
  fs.writeFileSync('datos/estatuto.json', JSON.stringify(salida, null, 1));
  console.log('Listo: ' + salida.length + ' fragmentos guardados en datos/estatuto.json');
}

main().catch(e => console.log('Error:', e.message));
