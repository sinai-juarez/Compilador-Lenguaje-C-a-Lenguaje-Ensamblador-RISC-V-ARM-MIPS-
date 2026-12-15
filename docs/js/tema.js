// Tema claro / oscuro. El script de <head> ya puso <html data-tema> antes de pintar; aquí se manejan
// los botones sol/luna, se guarda la elección y, mientras no haya elección, se sigue al sistema.
const CLAVE = "tema";
const sistemaClaro = matchMedia("(prefers-color-scheme: light)");

function guardado() {
  try {
    const t = localStorage.getItem(CLAVE);
    return t === "claro" || t === "oscuro" ? t : null;
  } catch {
    return null;
  }
}

function aplicar(tema) {
  document.documentElement.dataset.tema = tema;
  const otro = tema === "claro" ? "oscuro" : "claro";
  for (const b of document.querySelectorAll("[data-cambiar-tema]")) {
    b.setAttribute("aria-label", `Cambiar a modo ${otro}`);
    b.title = `Cambiar a modo ${otro}`;
  }
  const enlace = document.getElementById("enlace-diagrama");
  if (enlace) enlace.href = `img/Procesador-${tema}.svg`;
}

export function iniciarTema() {
  aplicar(document.documentElement.dataset.tema === "claro" ? "claro" : "oscuro");
  for (const b of document.querySelectorAll("[data-cambiar-tema]")) {
    b.addEventListener("click", () => {
      const nuevo = document.documentElement.dataset.tema === "claro" ? "oscuro" : "claro";
      try { localStorage.setItem(CLAVE, nuevo); } catch { /* sin almacenamiento: dura esta visita */ }
      aplicar(nuevo);
    });
  }
  sistemaClaro.addEventListener("change", (e) => {
    if (!guardado()) aplicar(e.matches ? "claro" : "oscuro");
  });
}
