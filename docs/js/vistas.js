// Navegación entre la página de inicio, el editor y las galerías (#ejemplos, #mis-programas).
// Sin dirección (o con la antigua "#acerca") se abre el inicio; "#resultados" y cualquier otra abren el editor.
// v4.1: el flujo de la app tiene 3 páginas (#editor → #compilado → #vhdl), con historial del navegador.
import { listaEjemplos } from "./lista-ejemplos.js";

const VISTAS = ["inicio", "guia", "editor", "compilado", "vhdl", "ejemplos", "mis-programas"];
export const VISTAS_APP = ["editor", "compilado", "vhdl"];
const LINEAS_VISTA = 14;

function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos);
  return e;
}

function tarjeta({ nombre, codigo, meta, alAbrir, botones = [], info = null }) {
  const vista = el("button", { type: "button", className: "tarjeta-vista", title: `Abrir ${info?.titulo ?? nombre} en el editor` },
    el("pre", { textContent: codigo.split("\n").slice(0, LINEAS_VISTA).join("\n") }));
  vista.addEventListener("click", alAbrir);
  return el("article", { className: "tarjeta-pen" },
    vista,
    el("div", { className: "tarjeta-info" },
      el("div", { className: "tarjeta-textos" },
        el("p", { className: "tarjeta-titulo", textContent: info?.titulo ?? nombre }),
        ...(info ? [
          el("p", { className: "tarjeta-desc", textContent: info.descripcion }),
          el("p", { className: "tarjeta-io" },
            el("span", {}, el("b", { textContent: "Entrada " }), info.entrada),
            el("span", {}, el("b", { textContent: "Salida " }), info.salida)),
        ] : []),
        el("p", { className: "tarjeta-meta", textContent: meta })),
      el("div", { className: "tarjeta-botones" }, ...botones)));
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
function botonChico(icono, titulo, fn) {
  const b = el("button", { type: "button", className: "boton chico", title: titulo });
  b.append(iconoSvg(icono));
  b.setAttribute("aria-label", titulo);
  b.addEventListener("click", fn);
  return b;
}

const lineas = (codigo) => `${codigo.split("\n").filter((l) => l.trim()).length} líneas`;

export function iniciarVistas({ ejemplos, menu, omitirGuia = () => false, alMostrarEditor = () => {}, alMostrar = () => {} }) {
  let anterior = null;
  function irA(nombre) {
    location.hash = nombre;
  }

  // ---------- Galería de ejemplos: lista que se abre al pasar el cursor (o al tocar) ----------
  function pintarEjemplos() {
    document.getElementById("tarjetas-ejemplos").replaceChildren(listaEjemplos(ejemplos, {
      alElegir: (nombre, codigo) => { menu.abrirPrograma(nombre, codigo, "ejemplo"); irA("editor"); },
    }));
  }

  function pintarMios() {
    const cont = document.getElementById("tarjetas-mios");
    const { almacen } = menu;
    document.getElementById("btn-guardar-actual").disabled = !almacen.disponible;
    if (!almacen.disponible) {
      cont.replaceChildren(el("p", { className: "galeria-vacia", textContent: "No es posible guardar en este navegador (el almacenamiento está bloqueado)." }));
      return;
    }
    const nombres = almacen.listar();
    if (!nombres.length) {
      cont.replaceChildren(el("p", { className: "galeria-vacia", textContent: "Aún no hay programas guardados. Los programas que guarde desde el editor aparecerán en esta lista." }));
      return;
    }
    cont.replaceChildren(...nombres.map((nombre) => {
      const codigo = almacen.obtener(nombre) ?? "";
      return tarjeta({
        nombre, codigo, meta: lineas(codigo),
        alAbrir: () => { menu.abrirPrograma(nombre, codigo, "Mis programas"); irA("editor"); },
        botones: [
          botonChico("i-pencil", `Renombrar ${nombre}`, () => menu.renombrar(nombre)),
          botonChico("i-trash", `Borrar ${nombre}`, () => menu.borrar(nombre)),
        ],
      });
    }));
  }

  function contar() {
    document.getElementById("cuenta-ejemplos").textContent = Object.keys(ejemplos).length || "";
    document.getElementById("cuenta-mios").textContent = menu.almacen.disponible ? (menu.almacen.listar().length || "") : "";
  }

  function mostrar() {
    contar();
    const hash = location.hash.slice(1);
    if (hash === "guia" && omitirGuia()) { location.replace("#editor"); return; }
    const actual = VISTAS.includes(hash) ? hash : (["", "acerca"].includes(hash) ? "inicio" : "editor");
    for (const v of VISTAS) document.getElementById(`vista-${v}`).hidden = v !== actual;
    document.body.dataset.vistaActual = actual;
    for (const a of document.querySelectorAll("[data-vista-nav]")) {
      if (a.dataset.vistaNav === actual) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }
    const vista = document.getElementById(`vista-${actual}`);
    if (actual !== "editor") vista.scrollTop = 0;
    if (actual === "ejemplos") pintarEjemplos();
    if (actual === "mis-programas") pintarMios();
    if (actual === "editor") alMostrarEditor();
    alMostrar(actual, anterior);
    anterior = actual;
  }

  document.getElementById("btn-guardar-actual").addEventListener("click", () => menu.guardarActual());
  document.getElementById("btn-abrir-c").addEventListener("click", () => menu.abrirSelector());
  document.getElementById("btn-nuevo").addEventListener("click", () => { menu.nuevo(); irA("editor"); });
  // Enlaces internos de la página de inicio: desplazan hasta la sección sin cambiar la dirección.
  for (const a of document.querySelectorAll("[data-ir]")) {
    a.addEventListener("click", (e) => {
      e.preventDefault();
      const destino = document.getElementById(a.dataset.ir);
      const suave = !matchMedia("(prefers-reduced-motion: reduce)").matches;
      destino.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
      destino.querySelector("h2")?.setAttribute("tabindex", "-1");
      destino.querySelector("h2")?.focus({ preventScroll: true });
    });
  }
  // v4.2: al abrir (o recargar) la página siempre se muestra primero el inicio, aunque la dirección traiga
  // #editor, #compilado o #vhdl; desde ahí el usuario elige qué hacer. Se reemplaza la entrada del historial
  // para que "Atrás" no regrese a la página anterior de la sesión pasada.
  if (location.hash && location.hash !== "#inicio") history.replaceState(null, "", location.pathname + location.search);
  window.addEventListener("hashchange", mostrar);
  mostrar();

  return {
    irA,
    refrescarMios: () => { contar(); if (location.hash === "#mis-programas") pintarMios(); },
  };
}
