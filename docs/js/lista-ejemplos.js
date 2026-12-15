// Lista de ejemplos que se abre al pasar el cursor (o al tocar): título, descripción, entrada y salida,
// el flujo del algoritmo y la ruta en el procesador. La usan la galería (#ejemplos) y la guía (#guia).
import { INFO_EJEMPLOS } from "./ejemplos-info.js";
import { dibujarFlujo, dibujarRuta } from "./diagramas-ejemplos.js";

function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
}
const NS = "http://www.w3.org/2000/svg";
function iconoSvg(id) {
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("class", "wb-i");
  svg.setAttribute("aria-hidden", "true");
  const use = document.createElementNS(NS, "use");
  use.setAttribute("href", `#${id}`);
  svg.append(use);
  return svg;
}
const lineas = (codigo) => `${codigo.split("\n").filter((l) => l.trim()).length} líneas`;

let rutas = null;
export const cargarRutas = () => (rutas ??= fetch("data/ejemplos-ruta.json").then((r) => r.json()).catch(() => ({})));
const puedeFlotar = matchMedia("(hover: hover) and (pointer: fine)");

/**
 * @param ejemplos  { nombre: código }
 * @param opciones  prefijo (para los id), textoBoton, alElegir(nombre, codigo), elegido (nombre marcado)
 */
export function listaEjemplos(ejemplos, { prefijo = "ej", textoBoton = "Abrir en el editor", alElegir, elegido = null }) {
  cargarRutas();
  const lista = el("ol", { className: "ej-lista" });

  function fila(nombre, codigo, n) {
    const info = INFO_EJEMPLOS[nombre] ?? { titulo: nombre, descripcion: "", entrada: "—", salida: "—" };
    const id = `${prefijo}-${n}`;
    const titulo = el("span", { className: "ej-titulo", textContent: info.titulo });
    if (nombre === elegido) titulo.append(el("span", { className: "ej-elegido", textContent: "Elegido" }));
    const cab = el("button", { type: "button", className: "ej-cab", ariaExpanded: "false" },
      el("span", { className: "ej-n", textContent: String(n).padStart(2, "0") }),
      titulo,
      el("span", { className: "ej-io", textContent: `${info.entrada} → ${info.salida.split(" (")[0]}` }),
      iconoSvg("i-chevron"));
    cab.setAttribute("aria-controls", id);
    const elegir = el("button", { type: "button", className: "boton primario" }, textoBoton);
    elegir.addEventListener("click", () => alElegir(nombre, codigo));
    const flujo = el("figure", { className: "ej-figura" }, el("figcaption", { textContent: "Flujo del algoritmo" }));
    const ruta = el("figure", { className: "ej-figura" }, el("figcaption", { textContent: "Ruta en el procesador RISC-V con Pipelining" }));
    const cuerpo = el("div", { className: "ej-cuerpo", id },
      el("div", { className: "ej-interior" },
        el("div", { className: "ej-texto" },
          el("p", { className: "ej-desc", textContent: info.descripcion }),
          el("dl", { className: "ej-datos" },
            el("div", {}, el("dt", { textContent: "Entrada" }), el("dd", { textContent: info.entrada })),
            el("div", {}, el("dt", { textContent: "Salida" }), el("dd", { textContent: info.salida }))),
          el("p", { className: "ej-archivo", textContent: `${nombre} · ${lineas(codigo)}` }),
          elegir),
        el("div", { className: "ej-graficas" }, flujo, ruta)));
    const li = el("li", { className: nombre === elegido ? "ej elegida" : "ej" }, cab, cuerpo);
    let dibujado = false, timer = 0;
    const abrir = (si) => {
      if (si) for (const otra of lista.querySelectorAll(".ej.abierta")) if (otra !== li) otra.cerrar();
      li.classList.toggle("abierta", si);
      cab.setAttribute("aria-expanded", String(si));
      if (si && !dibujado) {
        dibujado = true;
        flujo.insertAdjacentHTML("beforeend", dibujarFlujo(info.flujo));
        cargarRutas().then((r) => ruta.insertAdjacentHTML("beforeend", dibujarRuta(r[nombre])));
      }
    };
    li.cerrar = () => abrir(false);
    li.abrir = () => abrir(true);
    cab.addEventListener("click", () => abrir(!li.classList.contains("abierta")));
    // Con ratón se abre al pasar el cursor, con una pequeña espera para no abrir las filas que solo se cruzan.
    li.addEventListener("pointerenter", () => { if (puedeFlotar.matches) { clearTimeout(timer); timer = setTimeout(() => abrir(true), 140); } });
    li.addEventListener("pointerleave", () => { if (puedeFlotar.matches) { clearTimeout(timer); timer = setTimeout(() => abrir(false), 180); } });
    return li;
  }

  lista.append(...Object.entries(ejemplos).map(([nombre, codigo], i) => fila(nombre, codigo, i + 1)));
  return lista;
}
