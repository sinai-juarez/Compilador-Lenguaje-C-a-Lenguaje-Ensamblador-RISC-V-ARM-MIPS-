// Guía paso a paso (#guia): pregunta qué quiere hacer la persona y la lleva por una pantalla a la vez.
//   Camino "ejemplo": elegir ejemplo → arquitectura → compilar → resultado → VHDL
//   Camino "propio":  escribir código → arquitectura → compilar → resultado → VHDL
// Reutiliza el editor, el compilador y el resultado de app.js (no hay un segundo compilador).
// El editor de CodeMirror se mueve dentro de la guía en el paso "escribir" y vuelve a su lugar al salir.
import { INFO_EJEMPLOS } from "./ejemplos-info.js";
import { escapar, resaltarAsm } from "./resaltado.js";
import { nombreDescarga, textoError } from "./formato.js";
import { enlacesEmulador } from "./emular.js";
import { listaEjemplos } from "./lista-ejemplos.js";

const PLANTILLA = `// Escriba su programa aquí. El valor que devuelve main es el resultado.
int main() {
    int a = 5;
    int b = 7;
    return a + b;
}
`;

const ARQUITECTURAS = [
  ["riscv", "RISC-V", "RV32I · 32 registros", "Recomendada. Es la arquitectura del procesador RISC-V con Pipelining, que ejecuta el programa en el VHDL del último paso."],
  ["arm", "ARM", "ARMv7-A · 16 registros", "Genera ensamblador ARM, que puede probarse en el emulador en línea CPUlator."],
  ["mips", "MIPS", "MIPS32 · 32 registros", "Genera ensamblador MIPS, que puede probarse en CPUlator, MARS o QtSpim."],
];

const ETAPAS = [
  ["Léxico", "Separa el texto en palabras y símbolos"],
  ["Sintáctico", "Arma el árbol con la estructura del programa"],
  ["Semántico", "Revisa tipos, variables y funciones"],
  ["Código intermedio", "Traduce a instrucciones simples (TAC)"],
  ["Generación", "Escribe el ensamblador de la arquitectura"],
  ["Ensamblador", "Convierte cada instrucción en código máquina"],
];

// Nombres de fase que usa el compilador en sus errores, en el mismo orden que ETAPAS.
const FASES = ["Léxico", "Sintáctico", "Semántico", "TAC", "Generación", "Ensamblador"];

const PASOS = {
  ejemplo: ["ejemplo", "arquitectura", "compilar", "resultado", "vhdl"],
  propio: ["escribir", "arquitectura", "compilar", "resultado", "vhdl"],
};
const TITULOS = {
  ejemplo: ["Elija un ejemplo", "Pase el cursor sobre un ejemplo (o tóquelo) para ver qué hace, el flujo del algoritmo y la ruta que sigue en el procesador. Después presione «Usar este ejemplo»."],
  escribir: ["Escriba su programa", "Utilice C con una función main. El valor que devuelve main es el resultado del programa."],
  arquitectura: ["Elija la arquitectura", "El mismo programa en C se puede traducir para tres procesadores distintos."],
  compilar: ["Compile el programa", "Presione Compilar y vea cómo el programa pasa por cada etapa del compilador hasta llegar al procesador."],
  resultado: ["Revise el resultado", "Este es el programa traducido a ensamblador, listo para copiarse, descargarse o probarse en un emulador."],
  vhdl: ["Descargue el VHDL", "El archivo contiene la ROM y la RAM del procesador RISC-V con Pipelining con su programa ya cargado."],
};

function el(tag, props = {}, ...hijos) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...hijos.filter((h) => h !== null && h !== undefined && h !== false));
  return e;
}
const boton = (texto, clase, fn, extra = {}) => {
  const b = el("button", { type: "button", className: `boton ${clase}`, ...extra }, texto);
  b.addEventListener("click", fn);
  return b;
};

export function iniciarGuia(app) {
  const { editor, ejemplos, estado, menu, ponerDestino, compilar, alCompilar, copiar, descargar, guardarPref } = app;
  const raiz = document.getElementById("guia-contenido");
  const zonaEditor = document.getElementById("editor");
  const lugarEditor = zonaEditor.parentElement;

  let modo = null;          // "ejemplo" | "propio" | null (pantalla inicial)
  let paso = 0;
  let ejemplo = null;       // nombre del ejemplo elegido
  let error = null;         // último error de compilación dentro de la guía
  let compilando = false;

  const pasos = () => (modo ? PASOS[modo] : []);
  const actual = () => pasos()[paso];
  const vigente = () => Boolean(estado.resultado) && editor.obtener() === estado.codigoCompilado && estado.destino === estado.resultado.destino;

  function devolverEditor() {
    if (zonaEditor.parentElement !== lugarEditor) lugarEditor.append(zonaEditor);
  }

  function ir(n) {
    paso = Math.max(0, Math.min(n, pasos().length - 1));
    pintar({ enfocar: true });
  }

  // ---------- Pantallas ----------
  function pantallaInicio() {
    const opcion = (titulo, texto, accion, primario) => {
      const b = el("button", { type: "button", className: `guia-opcion${primario ? " recomendada" : ""}` },
        el("span", { className: "guia-opcion-titulo", textContent: titulo }),
        el("span", { className: "guia-opcion-texto", textContent: texto }),
        el("span", { className: "guia-opcion-accion", textContent: accion }));
      return b;
    };
    const conEjemplo = opcion("Probar con un ejemplo",
      `Elija uno de los ${Object.keys(ejemplos).length} programas ya escritos y vea cómo se traduce, paso a paso.`, "Ver ejemplos →", true);
    conEjemplo.addEventListener("click", () => { modo = "ejemplo"; error = null; ir(0); });
    const propio = opcion("Escribir mi propio código",
      "Empiece con un programa corto de muestra y modifíquelo. La guía le indica cada paso.", "Empezar a escribir →", false);
    propio.addEventListener("click", () => {
      modo = "propio"; error = null;
      if (estado.nombre !== "programa.c" || !editor.obtener().trim()) {
        editor.poner(PLANTILLA);
        editor.marcarError(null);
        app.ponerNombre("programa.c");
      }
      ir(0);
    });
    return el("div", { className: "guia-inicio" },
      el("h1", { className: "guia-pregunta", id: "guia-titulo", tabIndex: -1, textContent: "¿Qué desea hacer?" }),
      el("p", { className: "guia-sub", textContent: "Elija una opción. La página le indicará qué hacer en cada paso." }),
      el("div", { className: "guia-opciones" }, conEjemplo, propio),
      el("p", { className: "guia-nota" }, "¿Ya conoce el compilador? ", linkEditor("Vaya directamente al editor completo")));
  }

  function linkEditor(texto) {
    const a = el("a", { href: "#editor", className: "guia-enlace", textContent: texto });
    a.addEventListener("click", () => guardarPref("cc.guia", "no"));
    return a;
  }

  // La misma lista de la galería de Ejemplos: al pasar el cursor (o tocar) se abre con el flujo del
  // algoritmo y la ruta en el procesador; "Usar este ejemplo" lo carga y pasa al siguiente paso.
  function pantallaEjemplo() {
    const lista = listaEjemplos(ejemplos, {
      prefijo: "guia-ej",
      textoBoton: "Usar este ejemplo →",
      elegido: ejemplo,
      alElegir: (nombre, codigo) => {
        ejemplo = nombre;
        menu.abrirPrograma(nombre, codigo, "ejemplo");
        ir(paso + 1);
      },
    });
    return el("div", { className: "guia-lista-ej" }, lista);
  }

  function pantallaEscribir() {
    const marco = el("div", { className: "guia-editor" });
    marco.append(zonaEditor);
    const ayuda = el("details", { className: "guia-ayuda" },
      el("summary", { textContent: "¿Qué partes de C se pueden usar?" }),
      el("ul", {},
        el("li", { textContent: "Tipos int y char, punteros y arreglos" }),
        el("li", { textContent: "Funciones, incluso recursivas" }),
        el("li", { textContent: "if, while, do-while, for y switch" }),
        el("li", { textContent: "#define y printf" })),
      el("p", { textContent: "No se admiten struct, float, malloc ni scanf." }));
    const partes = [marco, ayuda];
    if (error) partes.unshift(cajaError());
    requestAnimationFrame(() => {
      if (error?.linea) editor.irA(error.linea, error.columna); else editor.enfocar();
    });
    return el("div", { className: "guia-escribir" }, ...partes);
  }

  function pantallaArquitectura() {
    const grupo = el("div", { className: "guia-arqs", role: "radiogroup", ariaLabel: "Arquitectura destino" });
    for (const [id, nombre, sub, texto] of ARQUITECTURAS) {
      const b = el("button", { type: "button", role: "radio", className: "guia-arq" },
        el("span", { className: "guia-arq-nombre", textContent: nombre }),
        el("span", { className: "guia-arq-sub", textContent: sub }),
        el("span", { className: "guia-arq-texto", textContent: texto }));
      b.setAttribute("aria-checked", String(estado.destino === id));
      b.addEventListener("click", () => {
        if (estado.destino !== id) ponerDestino(id);
        for (const o of grupo.children) o.setAttribute("aria-checked", String(o === b));
      });
      grupo.append(b);
    }
    return grupo;
  }

  function cajaError() {
    return el("div", { className: "guia-error", role: "alert" },
      el("p", { className: "guia-error-titulo", textContent: error.linea ? `El programa tiene un error en la línea ${error.linea}` : "El programa tiene un error" }),
      el("p", { className: "guia-error-texto", textContent: textoError(error) }));
  }

  // ---------- Paso "compilar": ilustración del chip, botón grande y las seis etapas ----------
  // La ilustración es una copia del SVG animado del editor (mismas clases, así toma la animación y los colores).
  function ilustracion() {
    const svg = document.querySelector(".ap-chip").cloneNode(true);
    const poner = (id, t) => { const n = svg.querySelector(`#${id}`); if (n) n.textContent = t; };
    const arq = ARQUITECTURAS.find(([id]) => id === estado.destino);
    poner("ilus-archivo", estado.nombre.length > 12 ? `${estado.nombre.slice(0, 11)}…` : estado.nombre);
    poner("ilus-arq", arq[1]);
    poner("ilus-sub", arq[2].split(" · ")[0]);
    poner("ilus-reg", arq[2].split(" · ")[1]);
    for (const n of svg.querySelectorAll("[id]")) n.removeAttribute("id");
    // El fondo de puntos lo pone el marco (CSS), para que cubra todo el ancho y no solo el dibujo.
    svg.querySelector("defs")?.remove();
    svg.querySelector('rect[fill^="url("]')?.remove();
    svg.classList.remove("ap-cambiando");
    return el("figure", { className: "ap-ilus guia-ilus", ariaHidden: "true" }, svg);
  }

  let tira = null, figura = null, botonCompilar = null, animacion = 0;
  const marcar = (i, clase) => tira?.children[i]?.classList.add(clase);
  function limpiarTira() { for (const li of tira?.children ?? []) li.className = ""; }

  // Las etapas se marcan una por una mientras compila; al llegar el resultado se completan (o se marca en rojo
  // la etapa donde se detuvo) y la guía pasa al resultado.
  function animarCompilacion() {
    let i = 0;
    limpiarTira();
    marcar(0, "actual");
    return new Promise((listo) => {
      animacion = setInterval(() => {
        if (i < ETAPAS.length - 1) { tira.children[i].className = "hecha"; i++; marcar(i, "actual"); }
        else { clearInterval(animacion); listo(); }
      }, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 170);
    });
  }

  function iniciarCompilacion() {
    error = null;
    compilando = true;
    raiz.querySelector(".guia-error")?.remove();
    raiz.querySelector(".guia-corregir")?.remove();
    botonCompilar.disabled = true;
    botonCompilar.lastChild.textContent = estado.listo ? "Compilando…" : "Cargando el compilador…";
    figura.classList.add("compilando");
    pintarPie();
    const animado = animarCompilacion();
    // El resultado llega por alCompilar (abajo); aquí solo se espera a que la animación termine.
    esperaAnimacion = animado;
    compilar();
  }
  let esperaAnimacion = Promise.resolve();

  function pantallaCompilar() {
    figura = ilustracion();
    tira = el("ol", { className: "guia-tira", ariaLabel: "Etapas del compilador" },
      ...ETAPAS.map(([n]) => el("li", {}, el("span", { textContent: n }))));
    if (vigente() && !error) for (const li of tira.children) li.className = "hecha";
    if (error) {
      const i = Math.max(0, FASES.indexOf(error.fase));
      [...tira.children].forEach((li, k) => { li.className = k < i ? "hecha" : k === i ? "fallo" : ""; });
    }
    botonCompilar = el("button", { type: "button", className: "boton primario guia-compilar" },
      iconoPlay(), document.createTextNode(vigente() && !error ? "Compilar de nuevo" : "Compilar"));
    botonCompilar.addEventListener("click", iniciarCompilacion);
    const partes = [figura, botonCompilar, tira];
    if (error) {
      partes.unshift(cajaError(), el("div", { className: "guia-fila guia-corregir" },
        modo === "propio"
          ? boton("Corregir el código", "primario", () => ir(pasos().indexOf("escribir")))
          : linkEditor("Abrir en el editor completo para corregirlo")));
    }
    partes.push(el("p", { className: "guia-nota guia-centro", textContent:
      !estado.listo ? "El compilador se está cargando; puede presionar Compilar y se compilará en cuanto esté listo."
        : vigente() && !error ? "Este programa ya está compilado. Puede continuar con «Ver el resultado» o compilarlo de nuevo."
        : "Al terminar, la guía pasa sola al resultado." }));
    const lineasCodigo = editor.obtener().split("\n").filter((l) => l.trim()).length;
    partes.push(el("details", { className: "guia-ayuda guia-ver-codigo" },
      el("summary", { textContent: `Ver el código que se va a compilar (${lineasCodigo} líneas)` }),
      el("pre", { className: "guia-codigo", textContent: editor.obtener() })));
    return el("div", { className: "guia-compilacion" }, ...partes);
  }

  function iconoPlay() {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("class", "wb-i");
    svg.setAttribute("aria-hidden", "true");
    const use = document.createElementNS(NS, "use");
    use.setAttribute("href", "#i-play");
    svg.append(use);
    return svg;
  }

  function pantallaResultado() {
    const r = estado.resultado;
    const etapas = el("ol", { className: "guia-etapas" },
      ...ETAPAS.map(([n, t]) => el("li", {}, el("b", { textContent: n }), el("span", { textContent: t }))));
    const pre = el("pre", { className: "guia-codigo guia-asm" });
    pre.innerHTML = resaltarAsm(r.ensamblador || "", r.destino);
    const copiarBtn = el("button", { type: "button", className: "boton oscuro" },
      el("span", { className: "wb-dos" }, el("span", { textContent: "Copiar" }), el("span", { textContent: "Copiado" })));
    copiarBtn.addEventListener("click", () => copiar(copiarBtn, r.ensamblador));
    const acciones = [copiarBtn, boton(`Descargar ${nombreDescarga(r.destino, "asm")}`, "oscuro", () => descargar(nombreDescarga(r.destino, "asm"), r.ensamblador))];
    const aviso = el("p", { className: "guia-nota guia-emu-aviso", role: "status" });
    const emuladores = enlacesEmulador(r, {
      descargar, nombreArchivo: nombreDescarga(r.destino, "asm"),
      avisar: (texto, clase) => { aviso.textContent = texto; aviso.dataset.clase = clase; },
    });
    return el("div", { className: "guia-resultado" },
      el("p", { className: "guia-ok", textContent: `✓ Compilado para ${ARQUITECTURAS.find(([id]) => id === r.destino)[1]} en ${r.ms} ms` }),
      el("p", { className: "guia-etiqueta", textContent: "Etapas por las que pasó el programa" }), etapas,
      el("div", { className: "guia-fila guia-fila-entre" },
        el("p", { className: "guia-etiqueta", textContent: "Ensamblador generado" }),
        el("div", { className: "guia-fila" }, ...acciones)),
      pre,
      emuladores.length ? el("section", { className: "guia-emu" },
        el("p", { className: "guia-etiqueta", textContent: "Pruébelo en un emulador en línea" }),
        el("p", { className: "guia-nota", textContent: "Elija un emulador: se abre en otra pestaña con su programa. En CPUlator presione Continue (F3) para ejecutarlo." }),
        el("div", { className: "guia-emu-lista" }, ...emuladores),
        aviso) : null,
      el("p", { className: "guia-nota" }, "Para ver el resultado de cada etapa (tokens, árbol, código intermedio), ", el("a", { href: "#compilado", className: "guia-enlace", textContent: "abra la vista detallada" }), "."));
  }

  function pantallaVhdl() {
    const r = estado.resultado;
    if (!r.vhdl) {
      const aviso = (r.avisos || []).find((a) => a.mensaje.startsWith("no se generó el VHDL"));
      return el("div", { className: "guia-error" },
        el("p", { className: "guia-error-titulo", textContent: "Este programa no tiene VHDL" }),
        el("p", { className: "guia-error-texto", textContent: aviso ? aviso.mensaje : "El programa no cabe en la ROM del procesador (1024 instrucciones)." }));
    }
    const archivo = nombreDescarga(r.destino, "vhd");
    const kb = (new Blob([r.vhdl]).size / 1024).toFixed(1);
    const extra = r.destino === "riscv" ? null
      : el("p", { className: "guia-nota", textContent: "El procesador es RISC-V, así que el archivo contiene la versión RISC-V de su programa, aunque haya elegido otra arquitectura." });
    return el("div", { className: "guia-vhdl" },
      el("div", { className: "guia-descarga" },
        el("div", {},
          el("p", { className: "guia-archivo", textContent: archivo }),
          el("p", { className: "guia-nota", textContent: `${r.vhdl.split("\n").length.toLocaleString("es-MX")} líneas · ${kb} KB` })),
        boton(`Descargar ${archivo}`, "primario grande", () => descargar(archivo, r.vhdl))),
      extra,
      el("p", { className: "guia-etiqueta", textContent: "Cómo simularlo en Active-HDL" }),
      el("ol", { className: "guia-lista" },
        el("li", {}, "Descargue el procesador del repositorio ", el("a", { className: "guia-enlace", href: "https://github.com/adrianarias2005-toexee/RISC-V-con-Pipelining", target: "_blank", rel: "noopener", textContent: "RISC-V con Pipelining" }), "."),
        el("li", { textContent: "Ejecute compile.do para compilar el procesador." }),
        el("li", {}, "Compile el archivo descargado y simúlelo:", el("pre", { className: "guia-comandos", textContent: `acom -2006 ${archivo}\nasim cfg_Programa_Compilado\nrun -all` })),
        el("li", { textContent: "El resultado de main aparece en la consola y queda en el registro x10." })),
      el("div", { className: "guia-final" },
        el("p", { className: "guia-final-titulo", textContent: "Terminó la guía" }),
        el("div", { className: "guia-fila" },
          boton("Compilar otro programa", "primario", () => { modo = null; paso = 0; ejemplo = null; error = null; pintar({ enfocar: true }); }),
          linkEditor("Ir al editor completo"))));
  }

  const PANTALLAS = { ejemplo: pantallaEjemplo, escribir: pantallaEscribir, arquitectura: pantallaArquitectura, compilar: pantallaCompilar, resultado: pantallaResultado, vhdl: pantallaVhdl };

  // ---------- Encabezado, contenido y botones ----------
  const progreso = document.getElementById("guia-progreso");
  const pie = document.getElementById("guia-pie");

  function puedeSeguir() {
    const p = actual();
    if (p === "ejemplo") return Boolean(ejemplo);
    if (p === "escribir") return editor.obtener().trim().length > 0;
    if (p === "compilar") return vigente();
    if (p === "resultado") return Boolean(estado.resultado);
    return p !== "vhdl";
  }

  function pintarPie() {
    if (!modo) { pie.replaceChildren(); return; }
    const atras = boton("← Anterior", "oscuro", () => (paso === 0 ? (modo = null, pintar({ enfocar: true })) : ir(paso - 1)));
    const hijos = [atras];
    if (actual() !== "vhdl") {
      const textos = { compilar: "Ver el resultado →", resultado: "Ver el VHDL →" };
      const sig = boton(textos[actual()] ?? "Siguiente →", "primario", () => ir(paso + 1));
      sig.disabled = !puedeSeguir();
      if (actual() === "ejemplo" && !ejemplo) sig.title = "Primero elija un ejemplo";
      if (actual() === "compilar" && !vigente()) sig.title = "Primero compile el programa";
      hijos.push(sig);
    }
    pie.replaceChildren(...hijos);
  }

  function pintarProgreso() {
    if (!modo) { progreso.replaceChildren(); return; }
    const total = pasos().length;
    progreso.replaceChildren(
      el("div", { className: "guia-arriba" },
        el("p", { className: "guia-paso-n", textContent: `Paso ${paso + 1} de ${total}` }),
        linkEditor("Salir de la guía e ir al editor completo")),
      el("ol", { className: "guia-barra", ariaLabel: `Paso ${paso + 1} de ${total}` },
        ...pasos().map((p, i) => {
          const li = el("li", { className: i < paso ? "hecho" : i === paso ? "actual" : "" }, el("span", { textContent: TITULOS[p][0] }));
          if (i === paso) li.setAttribute("aria-current", "step");
          return li;
        })));
  }

  function pintar({ enfocar = false } = {}) {
    // Sin resultado vigente no se puede estar en "resultado" ni en "vhdl".
    if (["resultado", "vhdl"].includes(actual()) && !estado.resultado) paso = pasos().indexOf("compilar");
    if (actual() !== "escribir") devolverEditor();
    pintarProgreso();
    if (!modo) {
      raiz.replaceChildren(pantallaInicio());
    } else {
      const [titulo, sub] = TITULOS[actual()];
      raiz.replaceChildren(
        el("h1", { className: "guia-titulo", id: "guia-titulo", tabIndex: -1, textContent: titulo }),
        el("p", { className: "guia-sub", textContent: sub }),
        PANTALLAS[actual()]());
    }
    pintarPie();
    if (enfocar) {
      document.getElementById("vista-guia").scrollTop = 0;
      if (actual() !== "escribir") document.getElementById("guia-titulo")?.focus({ preventScroll: true });
    }
  }

  // El resultado de la compilación llega aquí aunque se haya pedido antes de que el compilador cargara.
  alCompilar(async (r) => {
    if (location.hash !== "#guia" || !modo || actual() !== "compilar") { compilando = false; return; }
    if (r.ok) {
      await esperaAnimacion;
      for (const li of tira?.children ?? []) li.className = "hecha";
      await new Promise((ok) => setTimeout(ok, matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450));
      compilando = false;
      error = null;
      if (actual() === "compilar") ir(pasos().indexOf("resultado"));
    } else {
      clearInterval(animacion);
      compilando = false;
      error = r.error;
      pintar({ enfocar: true });
    }
  });
  editor.alCambiar(() => { if (location.hash === "#guia" && actual() === "escribir") { error = null; pintarPie(); } });

  return {
    mostrar() { pintar({ enfocar: true }); },
    ocultar: devolverEditor,
    alListo() { if (location.hash === "#guia" && actual() === "compilar") pintar(); },
  };
}
