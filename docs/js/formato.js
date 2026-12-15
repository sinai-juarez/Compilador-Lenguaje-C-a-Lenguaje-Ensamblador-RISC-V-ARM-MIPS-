// Funciones de formato sin DOM (se prueban con node --test).
export const EXTENSION = { riscv: ".s", arm: ".s", mips: ".asm" };
export const TAMANO_MAXIMO = 200000;

// El VHDL (para RISC-V, ARM y MIPS) es la ROM, la RAM y la configuration para el procesador del
// repositorio "RISC-V con Pipelining"; con ARM y MIPS lleva el programa compilado a RISC-V.
export function nombreDescarga(destino, tipo) {
  if (tipo === "vhd") return "programa_riscv.vhd";
  return `programa_${destino}${EXTENSION[destino]}`;
}

export function textoError(err) {
  if (err.linea) {
    return `${err.fase} · línea ${err.linea}, columna ${err.columna}: ${err.mensaje}`;
  }
  return `${err.fase}: ${err.mensaje}`;
}

export function filasTokens(tokens) {
  return (tokens || []).map(([tipo, valor, linea, columna]) => ({ tipo, valor, linea, columna }));
}

export function validarArchivoC(nombre, tamano) {
  if (!/\.[ch]$/i.test(nombre)) {
    return { ok: false, motivo: `"${nombre}" no es un archivo .c o .h` };
  }
  if (tamano > TAMANO_MAXIMO) {
    return { ok: false, motivo: `"${nombre}" excede el tamaño máximo permitido (200 KB)` };
  }
  return { ok: true };
}
