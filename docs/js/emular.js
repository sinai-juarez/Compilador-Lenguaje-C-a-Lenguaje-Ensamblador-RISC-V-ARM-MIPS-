// Enlaces que abren el ensamblador compilado en los emuladores en línea de su arquitectura.
// Lo usan el menú Emular del editor y el paso «Revise el resultado» de la guía.
import { EMULADORES, abrirEn } from "./emulador.js";

const MODO = {
  directa: "Se abre con el código ya cargado",
  archivo: "Descarga el archivo para subirlo",
};

/** Un enlace por emulador de `r.destino`. Al hacer clic:
 *  - el enlace apunta al emulador con el código dentro de la URL (cuando el emulador lo acepta);
 *  - si el emulador solo abre archivos, se descarga el archivo;
 *  - el código siempre se copia al portapapeles;
 *  - `avisar(texto, clase)` recibe lo que pasó, para mostrarlo. */
export function enlacesEmulador(r, { descargar, nombreArchivo, avisar, clase = "" }) {
  return (EMULADORES[r.destino] ?? []).map((emu) => {
    const a = document.createElement("a");
    a.className = `emu-opcion ${clase}`.trim();
    a.href = emu.url;
    a.target = "_blank";
    a.rel = "noopener";
    const nombre = document.createElement("strong");
    nombre.textContent = emu.nombre;
    const modo = document.createElement("span");
    modo.className = "emu-modo";
    modo.textContent = `${MODO[emu.carga]} · ${emu.sitio}`;
    const detalle = document.createElement("span");
    detalle.className = "emu-detalle";
    detalle.textContent = emu.detalle;
    a.append(nombre, modo, detalle);

    a.addEventListener("click", () => {
      // Se cambia el destino antes de que el navegador siga el enlace.
      const { texto, url, cargado } = abrirEn(emu, r.ensamblador, r.destino);
      a.href = url;
      let paso;
      if (emu.carga === "archivo") {
        descargar(nombreArchivo, texto);
        paso = `Se descargó ${nombreArchivo}: súbalo en ${emu.nombre}`;
      } else if (cargado) {
        paso = `${emu.nombre} se abrió con el código ya cargado`;
      } else {
        paso = `Pegue el código en ${emu.nombre} (Ctrl+V)`;
      }
      const copia = navigator.clipboard?.writeText(texto) ?? Promise.reject(new Error("sin portapapeles"));
      copia.then(
        () => avisar(`✓ ${paso}. También se copió al portapapeles.`, "exito"),
        () => avisar(`${paso}. No se pudo copiar al portapapeles; use el botón Copiar si lo necesita.`, cargado ? "exito" : "aviso"),
      );
    });
    return a;
  });
}
