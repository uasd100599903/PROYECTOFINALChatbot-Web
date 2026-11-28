// Busca los fragmentos del Estatuto que más se parecen a la pregunta
const fs = require('fs');

const VACIAS = new Set(['que', 'cual', 'cuales', 'como', 'los', 'las', 'del', 'una', 'uno', 'por', 'para',
  'con', 'sobre', 'establece', 'estatuto', 'segun', 'son', 'este', 'esta', 'sus', 'hay', 'donde', 'quien',
  'quienes', 'entre', 'desde', 'organico', 'universidad']);

let fragmentos = [];
let frecuencia = {};

function limpiar(texto) {
  return texto.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9 ]/g, ' ');
}

function palabras(texto) {
  return limpiar(texto).split(/\s+/).filter(p => p.length > 2 && !VACIAS.has(p));
}

function cargar(ruta) {
  fragmentos = JSON.parse(fs.readFileSync(ruta, 'utf8'));
  frecuencia = {};
  fragmentos.forEach(function (f) {
    f.palabras = palabras(f.texto);
    new Set(f.palabras).forEach(p => { frecuencia[p] = (frecuencia[p] || 0) + 1; });
  });
}

// da puntos a cada fragmento según las palabras de la pregunta que contiene
function buscar(pregunta, cantidad = 5) {
  const clave = [...new Set(palabras(pregunta))];
  const total = fragmentos.length;
  const resultados = fragmentos.map(function (f) {
    let puntos = 0;
    clave.forEach(function (p) {
      const raiz = p.length > 5 ? p.slice(0, -2) : p;     // para que "facultades" encuentre "facultad"
      const veces = f.palabras.filter(x => x.startsWith(raiz)).length;
      if (veces > 0) puntos += (1 + Math.log(veces)) * Math.log(1 + total / (1 + (frecuencia[p] || 1)));
    });
    return { texto: f.texto, puntos: puntos };
  });
  return resultados.filter(r => r.puntos > 0).sort((a, b) => b.puntos - a.puntos).slice(0, cantidad);
}

module.exports = { cargar, buscar };
