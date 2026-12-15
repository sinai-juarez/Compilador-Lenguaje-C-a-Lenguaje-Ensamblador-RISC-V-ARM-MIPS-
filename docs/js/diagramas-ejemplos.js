// Diagramas SVG de la galería de ejemplos: el flujo de cada algoritmo y la ruta que usa en el procesador.
// Se insertan en el DOM (no como <img>), así que sus colores salen de las variables CSS del tema.
// Todos los valores de los flujos vienen de ejecutar los programas (ver ejemplos-info.js).

const W = 520;
const CH = 6.6; // ancho aproximado de un carácter mono de 11 px

const esc = (t) => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const fmt = (n) => n.toLocaleString("es-MX");

function svg(h, cuerpo, etiqueta) {
  // La punta de flecha (#dg-f) está en los íconos compartidos de index.html.
  return `<svg class="dg" viewBox="0 0 ${W} ${h}" role="img" aria-label="${esc(etiqueta)}">${cuerpo}</svg>`;
}
const txt = (x, y, t, cls = "dg-t", ancla = "middle") => `<text x="${x}" y="${y}" class="${cls}" text-anchor="${ancla}">${esc(t)}</text>`;
const caja = (x, y, w, h, cls = "dg-caja", r = 6) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" class="${cls}"/>`;
const flecha = (x1, y1, x2, y2, cls = "dg-l") => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" class="${cls}" marker-end="url(#dg-f)"/>`;

// Parte un texto largo en renglones por sus separadores " · ".
function renglones(t, max = W - 32) {
  const out = [];
  let cur = "";
  for (const p of String(t).split(" · ")) {
    const cand = cur ? `${cur} · ${p}` : p;
    if (cand.length * CH > max && cur) { out.push(cur); cur = p; } else cur = cand;
  }
  if (cur) out.push(cur);
  return out;
}
// Devuelve el SVG del párrafo y la coordenada y de su último renglón.
function parrafo(x, y, t, cls = "dg-t dg-t3", ancla = "start", paso = 18) {
  const ls = renglones(t);
  return [ls.map((l, i) => txt(x, y + i * paso, l, cls, ancla)).join(""), y + (ls.length - 1) * paso];
}

// Una fila de cajas con texto, unidas por flechas; la última se resalta.
function cadenaCajas(y, pasos, { alto = 40, resaltarUltima = true } = {}) {
  const gap = 22;
  const anchos = pasos.map((p) => Math.max(56, Math.max(...p.map((l) => l.length)) * CH + 20));
  const total = anchos.reduce((a, b) => a + b, 0) + gap * (pasos.length - 1);
  const esc2 = total > W - 16 ? (W - 16) / total : 1;
  let x = (W - total * esc2) / 2;
  let out = `<g transform="translate(${x} 0) scale(${esc2} 1)">`;
  x = 0;
  pasos.forEach((lineas, i) => {
    const w = anchos[i];
    const ultima = resaltarUltima && i === pasos.length - 1;
    out += caja(x, y, w, alto, ultima ? "dg-caja dg-acento" : "dg-caja");
    lineas.forEach((l, k) => {
      const yy = y + alto / 2 + 4 + (k - (lineas.length - 1) / 2) * 14;
      out += txt(x + w / 2, yy, l, k === 0 && lineas.length > 1 ? "dg-t dg-t3" : ultima ? "dg-t dg-fuerte" : "dg-t");
    });
    if (i < pasos.length - 1) out += flecha(x + w + 3, y + alto / 2, x + w + gap - 3, y + alto / 2);
    x += w + gap;
  });
  return `${out}</g>`;
}

// ---------- Tipos de flujo ----------

function collatz(n) {
  const s = [n];
  while (n !== 1) { n = n % 2 === 0 ? n / 2 : 3 * n + 1; s.push(n); }
  return s;
}

const FLUJOS = {
  // Secuencia de Collatz en escala logarítmica, con inicio, máximo y final.
  trayectoria({ inicio, nota }) {
    const s = collatz(inicio);
    const max = Math.max(...s), iMax = s.indexOf(max);
    const x0 = 44, x1 = W - 16, y0 = 24, y1 = 150;
    const X = (i) => x0 + (i / (s.length - 1)) * (x1 - x0);
    const Y = (v) => y1 - (Math.log2(v) / Math.log2(max)) * (y1 - y0);
    let c = "";
    for (const v of [1, 10, 100, 1000, max]) {
      c += `<line x1="${x0}" x2="${x1}" y1="${Y(v)}" y2="${Y(v)}" class="dg-rejilla"/>` + txt(x0 - 6, Y(v) + 4, fmt(v), "dg-t dg-t3", "end");
    }
    c += `<polyline class="dg-serie" points="${s.map((v, i) => `${X(i).toFixed(1)},${Y(v).toFixed(1)}`).join(" ")}"/>`;
    c += `<circle cx="${X(0)}" cy="${Y(inicio)}" r="3.5" class="dg-punto"/>` + txt(X(0) + 8, Y(inicio) + 16, `inicio ${inicio}`, "dg-t", "start");
    c += `<circle cx="${X(iMax)}" cy="${Y(max)}" r="4" class="dg-punto dg-punto-acento"/>` + txt(X(iMax), Y(max) - 9, `máximo ${fmt(max)} (paso ${iMax})`, "dg-t dg-fuerte");
    c += `<circle cx="${X(s.length - 1)}" cy="${Y(1)}" r="3.5" class="dg-punto"/>` + txt(X(s.length - 1), Y(1) + 16, `1 en el paso ${s.length - 1}`, "dg-t", "end");
    const [p, yf] = parrafo(x0, 178, nota ?? `${s.length - 1} pasos · escala logarítmica`);
    c += p;
    return svg(yf + 8, c, `Secuencia de Collatz desde ${inicio}: ${s.length - 1} pasos, máximo ${max}`);
  },

  // Valor acumulado después de cada operación, como columnas.
  acumulador({ pasos, final, nota }) {
    const max = Math.max(...pasos.map((p) => p[1]));
    const x0 = 16, base = 132, alto = 92, w = (W - 2 * x0) / pasos.length;
    let c = `<line x1="${x0}" x2="${W - x0}" y1="${base}" y2="${base}" class="dg-rejilla"/>`;
    pasos.forEach(([op, v], i) => {
      const h = Math.max(2, (v / max) * alto), x = x0 + i * w + 6, ultima = i === pasos.length - 1;
      c += `<rect x="${x}" y="${base - h}" width="${w - 12}" height="${h}" rx="3" class="${ultima ? "dg-barra dg-barra-acento" : "dg-barra"}"/>`;
      c += txt(x + (w - 12) / 2, base - h - 6, fmt(v), ultima ? "dg-t dg-fuerte" : "dg-t");
      c += txt(x + (w - 12) / 2, base + 16, op, "dg-t dg-t3");
    });
    const [p, yf] = parrafo(x0, 172, nota ?? `resultado: ${final}`, "dg-t");
    c += p;
    return svg(yf + 8, c, `Valores acumulados; resultado ${final}`);
  },

  // Cadena de pasos (cajas y flechas), en una o varias filas.
  pasos({ filas, nota }) {
    let c = "", y = 14;
    for (const fila of filas) { c += cadenaCajas(y, fila.map((p) => (Array.isArray(p) ? p : [p]))); y += 62; }
    let yf = y - 20;
    if (nota) { const [p, yy] = parrafo(W / 2, y + 2, nota, "dg-t dg-t3", "middle"); c += p; yf = yy; }
    return svg(yf + 10, c, nota ?? "Pasos del programa");
  },

  // Nueve comparaciones convertidas en bits.
  bits({ comparaciones, valor }) {
    const n = comparaciones.length, w = (W - 32) / n;
    let c = "";
    comparaciones.forEach(([expr, b], i) => {
      const x = 16 + i * w;
      c += caja(x + 3, 30, w - 6, 40, b ? "dg-caja dg-acento" : "dg-caja");
      c += txt(x + w / 2, 56, b, b ? "dg-t dg-fuerte dg-grande" : "dg-t dg-t3 dg-grande");
      c += txt(x + w / 2, 20, expr, "dg-t dg-t3 dg-chico");
    });
    c += txt(W / 2, 100, `${comparaciones.map((p) => p[1]).join("")}₂ = ${valor}`, "dg-t dg-fuerte");
    c += txt(W / 2, 120, "cada resultado se agrega como un bit: c = c × 2 + (comparación)", "dg-t dg-t3");
    return svg(130, c, `Bits ${comparaciones.map((p) => p[1]).join("")} = ${valor}`);
  },

  // Recursión: factorial, árbol de Fibonacci y pasos del MCD.
  recursion() {
    let c = txt(16, 22, "factorial(5)", "dg-t dg-t3", "start");
    c += cadenaCajas(30, [["5"], ["× 4"], ["× 3"], ["× 2"], ["× 1"], ["= 120"]], { alto: 30 });
    c += txt(16, 92, "fib(10): 177 llamadas", "dg-t dg-t3", "start");
    const nodos = [[260, 104, "fib(10)"], [170, 136, "fib(9)"], [350, 136, "fib(8)"],
      [120, 168, "fib(8)"], [220, 168, "fib(7)"], [300, 168, "fib(7)"], [400, 168, "fib(6)"]];
    const aristas = [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]];
    for (const [a, b] of aristas) c += `<line x1="${nodos[a][0]}" y1="${nodos[a][1] + 9}" x2="${nodos[b][0]}" y2="${nodos[b][1] - 13}" class="dg-l"/>`;
    nodos.forEach(([x, y, t], i) => { c += caja(x - 30, y - 13, 60, 22, i === 0 ? "dg-caja dg-acento" : "dg-caja", 11) + txt(x, y + 2, t, i === 0 ? "dg-t dg-fuerte" : "dg-t"); });
    c += txt(260, 200, "… hasta fib(1) y fib(0) · resultado 55", "dg-t dg-t3");
    c += txt(16, 226, "mcd(48, 36)", "dg-t dg-t3", "start");
    c += cadenaCajas(234, [["48, 36"], ["36, 12"], ["12, 0"], ["= 12"]], { alto: 30 });
    c += txt(W / 2, 290, "120 + 55 + 12 = 187", "dg-t dg-fuerte");
    return svg(300, c, "Factorial de 5, árbol de Fibonacci de 10 y MCD de 48 y 36");
  },

  // Arreglo antes y después, con líneas que muestran a dónde se movió cada valor.
  ordenar({ antes, nota }) {
    const despues = [...antes].sort((a, b) => a - b);
    const n = antes.length, w = 44, x0 = (W - n * w) / 2;
    let c = txt(x0 - 8, 38, "antes", "dg-t dg-t3", "end") + txt(x0 - 8, 148, "después", "dg-t dg-t3", "end");
    antes.forEach((v, i) => {
      const j = despues.indexOf(v);
      c += `<path d="M${x0 + i * w + w / 2},${52} C${x0 + i * w + w / 2},${92} ${x0 + j * w + w / 2},${96} ${x0 + j * w + w / 2},${130}" class="dg-l dg-curva"/>`;
    });
    antes.forEach((v, i) => { c += caja(x0 + i * w + 3, 20, w - 6, 30) + txt(x0 + i * w + w / 2, 40, v); });
    despues.forEach((v, i) => { c += caja(x0 + i * w + 3, 132, w - 6, 30, "dg-caja dg-acento") + txt(x0 + i * w + w / 2, 152, v, "dg-t dg-fuerte"); });
    const [p, yf] = parrafo(W / 2, 188, nota, "dg-t dg-t3", "middle");
    c += p;
    return svg(yf + 8, c, `Arreglo ${antes.join(", ")} ordenado: ${despues.join(", ")}`);
  },

  // Variables y arreglo antes y después de usar punteros.
  punteros() {
    const fila = (y, etiqueta, celdas) => {
      let s = txt(96, y + 20, etiqueta, "dg-t dg-t3", "end");
      celdas.forEach(([v, cambio], i) => { s += caja(108 + i * 50, y, 44, 30, cambio ? "dg-caja dg-acento" : "dg-caja") + txt(130 + i * 50, y + 20, v, cambio ? "dg-t dg-fuerte" : "dg-t"); });
      return s;
    };
    let c = txt(130, 14, "x", "dg-t dg-t3") + txt(180, 14, "y", "dg-t dg-t3");
    c += txt(330, 14, "arr[0..3]", "dg-t dg-t3");
    c += fila(22, "antes", [["3"], ["40"], [""], ["1"], ["2"], ["3"], ["4"]]);
    c += fila(78, "después", [["40", 1], ["3", 1], [""], ["1"], ["20", 1], ["8", 1], ["4"]]);
    c += txt(W / 2, 134, "intercambiar(&x, &y) · *q = 20 · q[1] += 5", "dg-t dg-t3");
    c += txt(W / 2, 156, "x − y + suma(arr) + (&arr[3] − &arr[0]) = 40 − 3 + 33 + 3 = 73", "dg-t dg-fuerte");
    return svg(166, c, "Intercambio de x e y y cambios en el arreglo mediante punteros");
  },

  // Cadenas como celdas de caracteres.
  cadenas() {
    const fila = (y, s, nota) => {
      let o = "";
      [...s].forEach((ch, i) => { o += caja(16 + i * 24, y, 21, 26, "dg-caja", 4) + txt(26.5 + i * 24, y + 17, ch === " " ? "␣" : ch); });
      o += caja(16 + s.length * 24, y, 21, 26, "dg-caja dg-tenue", 4) + txt(26.5 + s.length * 24, y + 17, "\\0", "dg-t dg-t3");
      return o + txt(16 + (s.length + 1) * 24 + 8, y + 17, nota, "dg-t dg-fuerte", "start");
    };
    let c = fila(12, "Hola mundo", "10") + fila(48, "abc", "3") + fila(84, "xyz", "3");
    c += txt(16, 136, "char c = 127; c + 1 → −128 (desborda)  +1", "dg-t", "start");
    c += txt(16, 158, "saludo[0] = 'H' = 72 · otro[2] = 'c' = 99", "dg-t", "start");
    c += txt(16, 184, "10 + 3 + 3 + 1 + 72 + 99 = 188", "dg-t dg-fuerte", "start");
    return svg(194, c, "Longitudes de cadenas y desbordamiento de char");
  },

  // Matriz y su cuadrado, con la diagonal resaltada.
  matrices({ m }) {
    const r = m.map((f, i) => f.map((_, j) => m[i].reduce((s, _v, k) => s + m[i][k] * m[k][j], 0)));
    const dibuja = (x, mat, titulo, traza) => {
      let o = txt(x + 75, 16, titulo, "dg-t dg-t3");
      mat.forEach((f, i) => f.forEach((v, j) => { o += caja(x + j * 50, 26 + i * 34, 46, 30, i === j ? "dg-caja dg-acento" : "dg-caja", 4) + txt(x + j * 50 + 23, 46 + i * 34, v, i === j ? "dg-t dg-fuerte" : "dg-t"); }));
      return o + txt(x + 75, 148, `traza ${traza}`, "dg-t");
    };
    let c = dibuja(28, m, "m", 15) + txt(206, 82, "×  m  =", "dg-t dg-t3") + dibuja(262, r, "m²", 261);
    c += txt(W / 2, 176, "261 + 15 + sizeof(m) 36 + sizeof(int) 4 = 316 → 316 mód 256 = 60", "dg-t dg-fuerte");
    return svg(186, c, "Matriz de 3 por 3 y su cuadrado");
  },

  // Condiciones && y || : qué llamadas se evalúan y cuáles no.
  cortocircuito() {
    const filas = [
      ["marcar(0) && marcar(1)", [1, 0], "falso → no suma 100"],
      ["marcar(1) || marcar(1)", [1, 0], "verdadero → +10"],
      ["marcar(1) && marcar(0)", [1, 1], "falso → +5"],
    ];
    let c = "";
    filas.forEach(([expr, evaluadas, res], i) => {
      const y = 12 + i * 40;
      c += txt(16, y + 19, expr, "dg-t", "start");
      evaluadas.forEach((e, k) => { c += caja(196 + k * 70, y, 62, 28, e ? "dg-caja dg-acento" : "dg-caja dg-tenue dg-punteada", 14) + txt(227 + k * 70, y + 18, e ? "llamada" : "omitida", e ? "dg-t dg-fuerte" : "dg-t dg-t3"); });
      c += txt(348, y + 19, res, "dg-t dg-t3", "start");
    });
    c += txt(16, 150, "4 llamadas × 7 = 28 · r = 15 · a = 10", "dg-t", "start");
    c += txt(16, 172, "15 + 28 + 10 = 53", "dg-t dg-fuerte", "start");
    return svg(182, c, "Evaluación en cortocircuito: 4 llamadas");
  },

  // Criba de Eratóstenes: 1 a 100 con los primos resaltados.
  criba() {
    const primo = (n) => { if (n < 2) return false; for (let d = 2; d * d <= n; d++) if (n % d === 0) return false; return true; };
    let c = "";
    for (let n = 1; n <= 100; n++) {
      const i = (n - 1) % 20, j = Math.floor((n - 1) / 20), p = primo(n);
      c += caja(16 + i * 24.4, 8 + j * 24, 21.4, 21, p ? "dg-caja dg-acento" : "dg-caja dg-tenue", 3) + txt(26.7 + i * 24.4, 23 + j * 24, n, p ? "dg-t dg-fuerte dg-chico" : "dg-t dg-t3 dg-chico");
    }
    c += txt(16, 146, "25 primos hasta 100 · 168 menores que 1000", "dg-t", "start");
    c += txt(16, 168, "168 + grande[599] % 100 (99) = 267", "dg-t dg-fuerte", "start");
    return svg(178, c, "Criba de Eratóstenes del 1 al 100");
  },

  // Ciclo con un cuerpo muy largo que no cabe en la ROM de RISC-V.
  ciclo() {
    let c = caja(16, 30, 120, 40) + txt(76, 54, "for i = 0..2");
    c += flecha(136, 50, 176, 50);
    for (let k = 0; k < 8; k++) c += caja(180 + k * 22, 34, 18, 32, "dg-caja dg-tenue", 3);
    c += txt(268, 88, "400 operaciones s += (i ^ k) % 7", "dg-t dg-t3");
    c += `<path d="M360,50 H392 V104 H76 V72" class="dg-l" marker-end="url(#dg-f)"/>` + txt(234, 120, "salto de regreso de más de 16 000 instrucciones", "dg-t dg-t3");
    c += caja(400, 30, 104, 40, "dg-caja dg-acento") + txt(452, 54, "s % 256 = 7", "dg-t dg-fuerte");
    c += txt(16, 150, "RISC-V: 16 014 instrucciones, la ROM tiene 1024 → no cabe", "dg-t dg-fuerte", "start");
    c += txt(16, 170, "En ARM y MIPS sí se compila y devuelve 7", "dg-t", "start");
    return svg(180, c, "Ciclo con cuerpo de 400 operaciones");
  },

  // switch: valor que aporta cada i.
  tablaSwitch({ filas, total }) {
    const w = (W - 32) / filas.length;
    let c = txt(16, 16, "i", "dg-t dg-t3", "start") + txt(16, 92, "clasificar(i)", "dg-t dg-t3", "start");
    filas.forEach(([i, r], k) => {
      const x = 16 + k * w;
      c += txt(x + w / 2, 38, i, "dg-t");
      const salta = r === null;
      c += caja(x + 3, 48, w - 6, 28, salta ? "dg-caja dg-tenue dg-punteada" : r === 23 ? "dg-caja dg-acento" : "dg-caja", 4);
      c += txt(x + w / 2, 67, salta ? "cont." : r, salta ? "dg-t dg-t3 dg-chico" : "dg-t");
    });
    const [p, yf] = parrafo(16, 120, "i % 5: 0 → 10 · 1 y 2 → 20 + 3 = 23 · 3 → 3 · 4 → −1 (default) · i = 7 → continue");
    c += p + txt(16, yf + 26, `suma = ${total}`, "dg-t dg-fuerte", "start");
    return svg(yf + 36, c, `Valores del switch para i de 0 a 11; suma ${total}`);
  },

  // Texto con las vocales resaltadas.
  vocales({ texto }) {
    let c = "";
    [...texto].forEach((ch, i) => {
      const v = "aeiou".includes(ch);
      c += caja(16 + i * 18.6, 14, 16, 28, v ? "dg-caja dg-acento" : ch === " " ? "dg-caja dg-tenue" : "dg-caja", 3) + txt(24 + i * 18.6, 33, ch === " " ? "" : ch, v ? "dg-t dg-fuerte" : "dg-t dg-t3");
    });
    c += txt(16, 70, "10 vocales × 10 = 100", "dg-t", "start");
    const [p, yf] = parrafo(16, 92, "v = {3, 1, 4, 1, 5, 9} · case 1 → +100 · case 9 → +7 · default → +v[i] · total 219", "dg-t");
    c += p + txt(16, yf + 26, "100 + 219 = 319", "dg-t dg-fuerte", "start");
    return svg(yf + 36, c, `Vocales de "${texto}": 10`);
  },
};

export function dibujarFlujo(flujo) {
  return flujo && FLUJOS[flujo.tipo] ? FLUJOS[flujo.tipo](flujo) : "";
}

// ---------- Ruta de datos del procesador ----------
// Grosor de cada conexión según la fracción de instrucciones ejecutadas que pasan por ella.

export function dibujarRuta(m) {
  if (!m) return "";
  if (!m.cabe_en_rom) {
    const c = caja(16, 20, W - 32, 70, "dg-caja dg-tenue dg-punteada") +
      txt(W / 2, 50, `${fmt(m.palabras_rom)} instrucciones > ROM de 1024 palabras`, "dg-t dg-fuerte") +
      txt(W / 2, 72, "no se ejecuta en el procesador RISC-V con Pipelining", "dg-t dg-t3");
    return svg(104, c, "El programa no cabe en la ROM");
  }
  const T = m.ejecutadas;
  const alu = m.alu_r + m.alu_i + m.lw + m.sw;
  const g = (n) => (1.2 + 7 * (n / T)).toFixed(2);
  const pct = (n) => `${Math.round((100 * n) / T)} %`;
  const u = [ // x, ancho, etiqueta, uso
    [16, 44, "PC", T], [78, 86, "Mem. instr.", T], [184, 80, "Registros", T],
    [284, 50, "ALU", alu], [354, 86, "Mem. datos", m.lw + m.sw], [460, 44, "WB", m.alu_r + m.alu_i + m.lw],
  ];
  const y = 40, h = 40, mid = y + h / 2;
  let c = "";
  const con = (x1, x2, n) => `<line x1="${x1}" y1="${mid}" x2="${x2}" y2="${mid}" class="dg-ruta" style="stroke-width:${g(n)}"/>`;
  c += con(60, 78, T) + con(164, 184, T) + con(264, 284, alu) + con(334, 354, m.lw + m.sw);
  c += `<path d="M334,${mid - 8} H344 V${y - 12} H482 V${mid - 8}" class="dg-ruta" style="stroke-width:${g(m.alu_r + m.alu_i)}" fill="none"/>`;
  c += con(440, 460, m.lw);
  c += `<path d="M482,${y + h} V${y + h + 16} H224 V${y + h}" class="dg-ruta dg-ruta-wb" style="stroke-width:${g(m.alu_r + m.alu_i + m.lw)}" fill="none"/>`;
  // Comparador de saltos (en la etapa ID) y regreso al PC
  c += `<path d="M224,${y} V${y - 22} H38 V${y}" class="dg-ruta dg-ruta-salto" style="stroke-width:${g(m.salto)}" fill="none"/>`;
  c += caja(191, y - 31, 66, 18, "dg-caja dg-comparador", 9) + txt(224, y - 18, "comparador", "dg-t dg-chico");
  for (const [x, w, et, uso] of u) {
    const fuerte = uso / T > 0.5;
    c += caja(x, y, w, h, fuerte ? "dg-caja dg-unidad dg-acento" : "dg-caja dg-unidad") + txt(x + w / 2, mid + 4, et, fuerte ? "dg-t dg-fuerte" : "dg-t");
  }
  const etq = [["ALU R", m.alu_r], ["ALU inm.", m.alu_i], ["lw", m.lw], ["sw", m.sw], ["saltos", m.salto]];
  c += txt(16, 128, etq.map(([e, n]) => `${e} ${pct(n)}`).join(" · "), "dg-t dg-t3", "start");
  const [p, yf] = parrafo(16, 150, `${fmt(T)} instrucciones ejecutadas · ${fmt(m.palabras_rom)} palabras en la ROM · x10 = ${m.resultado}`, "dg-t");
  c += p;
  return svg(yf + 10, c, `Ruta de datos: ${T} instrucciones ejecutadas`);
}
