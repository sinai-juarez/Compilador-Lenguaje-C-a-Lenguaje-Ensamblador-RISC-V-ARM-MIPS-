// Prepara el ensamblador de ARM, MIPS y RISC-V para correrlo en un emulador en línea
// (CPUlator, Venus o JsSpim) y arma el enlace que lo abre con el código ya cargado.
// Funciones sin DOM (se prueban con node --test).
//
// El compilador termina el programa como lo espera su procesador: ARM con `svc #0`
// (exit de Linux) y MIPS con `syscall` 17 (exit2 de MARS). Un emulador sin Linux no sabe
// qué hacer con `svc`, y no todos los simuladores tipo SPIM tienen la llamada 17. RISC-V (el del
// procesador "RISC-V con Pipelining", que no tiene ecall) guarda el resultado en la palabra 0 de la
// RAM, que en el emulador es código. Aquí se cambia solo ese final y se agrega un encabezado que
// explica cómo usar el código.
//
// ARM y MIPS se muestran ya preparados para CPUlator (AL_COMPILAR). RISC-V se muestra tal como lo
// ejecuta su procesador y se prepara al abrirlo en un emulador. Venus y JsSpim piden pequeños
// cambios propios (ver VARIANTES).

// Emuladores en línea de cada arquitectura. `carga` dice cómo llega el código:
//   "directa": el enlace abre el emulador con el código ya cargado (va dentro de la URL);
//   "archivo": el emulador solo abre archivos, así que se descarga el .s para subirlo.
// En todos los casos el código también se copia al portapapeles.
const cpulator = (sys, nombre) => ({
  id: "cpulator", nombre, carga: "directa", sitio: "cpulator.01xz.net",
  url: `https://cpulator.01xz.net/?sys=${sys}`,
  // CPUlator descarga lo que indique `loadasm`, lo pone en su editor y lo compila. Lee la URL
  // cortando en "&" y "=" y luego decodifica cada valor, por eso el valor completo va codificado.
  // Toma como nombre del archivo lo que sigue a la última "/": el "#/programa_….s" final se lo da
  // (el navegador no envía el "#…" al leer la URL de datos).
  enlace: (texto, destino) => `https://cpulator.01xz.net/?sys=${sys}&loadasm=${encodeURIComponent(
    `data:text/plain;base64,${base64(texto)}#/programa_${destino}.s`)}`,
});

export const EMULADORES = {
  arm: [
    { ...cpulator("arm", "CPUlator ARMv7"), detalle: "Al terminar, el resultado de main queda en r0" },
  ],
  mips: [
    { ...cpulator("mipsr5-spim", "CPUlator MIPS32 (SPIM)"), detalle: "El resultado de main se imprime en la terminal" },
    { id: "jsspim", nombre: "JsSpim", carga: "archivo", sitio: "shawnzhong.com",
      url: "https://shawnzhong.com/JsSpim/", detalle: "Suba el archivo .s descargado con «upload your own» y presione Run" },
  ],
  riscv: [
    { ...cpulator("rv32-spim", "CPUlator RISC-V RV32 (SPIM)"), detalle: "El resultado de main se imprime en la terminal" },
    { id: "venus", nombre: "Venus", carga: "directa", sitio: "venus.cs61c.org",
      url: "https://venus.cs61c.org/", detalle: "Si abre en su terminal: pestaña Simulator → Assemble & Simulate from Editor → Run",
      // Venus lee `code` y cambia "\\n" y "\\t" por salto de línea y tabulador; override evita su pregunta.
      // Venus abre en la última pestaña usada (al principio, su terminal); su parámetro `tab` no sirve
      // porque lo reemplaza esa pestaña guardada. El código queda en Editor y Simulator lo ensambla.
      enlace: (texto) => `https://venus.cs61c.org/?override=true&code=${encodeURIComponent(texto)}` },
  ],
};

/** Las URL muy largas no las aceptan todos los navegadores y servidores: arriba de esto se abre
 *  el emulador vacío y el código se pega desde el portapapeles. */
export const MAX_URL = 60000;

/** Prepara el código para un emulador y dice cómo abrirlo: { texto, url, cargado }.
 *  `cargado` es verdadero cuando la URL ya lleva el código. */
export function abrirEn(emu, asm, destino) {
  const texto = paraEmulador(asm, destino, emu.id);
  const url = emu.enlace?.(texto, destino);
  return url && url.length <= MAX_URL ? { texto, url, cargado: true } : { texto, url: emu.url, cargado: false };
}

function base64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = "";
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

/** Destinos cuyo ensamblador se muestra ya preparado para el emulador. */
export const AL_COMPILAR = new Set(["arm", "mips"]);

// Final que imprime el resultado de main (a0) y termina, con las llamadas tipo SPIM de CPUlator.
const FIN_RISCV = (s) => [
  `${s}li a7, 1              # print_int: muestra el resultado de main`,
  `${s}ecall`,
  `${s}li a0, 10             # '\\n'`,
  `${s}li a7, 11             # print_char`,
  `${s}ecall`,
  `${s}li a7, 10             # exit`,
  `${s}ecall`,
].join("\n");

// Venus usa otra convención: el número de llamada va en a0 y el argumento en a1.
const FIN_VENUS = (s) => [
  `${s}mv a1, a0             # print_int: muestra el resultado de main`,
  `${s}li a0, 1`,
  `${s}ecall`,
  `${s}li a1, 10             # salto de línea`,
  `${s}li a0, 11             # print_char`,
  `${s}ecall`,
  `${s}li a0, 10             # exit`,
  `${s}ecall`,
].join("\n");

const ENCABEZADO_VENUS = [
  "# ==============================================================",
  "# RISC-V: el mismo programa del procesador RISC-V con Pipelining.",
  "# Solo cambia el final: en vez de guardar a0 en la RAM, lo imprime.",
  "# Emulador: Venus  https://venus.cs61c.org",
  "#   1) Pestaña Simulator   2) Assemble & Simulate from Editor",
  "#   3) Run. El resultado de main se imprime en la consola y lo",
  "#      impreso con printf queda en la memoria desde __salida.",
  "# ==============================================================",
];

const ENCABEZADO_RISCV = [
  "# ==============================================================",
  "# RISC-V: el mismo programa del procesador RISC-V con Pipelining.",
  "# Solo cambia el final: en vez de guardar a0 en la RAM, lo imprime.",
  "# Programa completo: se ensambla y se ejecuta tal cual.",
  "# Emulador: CPUlator RISC-V  https://cpulator.01xz.net/?sys=rv32-spim",
  "#   (también se ejecuta en RARS)",
  "#   1) Si el código no aparece cargado, péguelo en el editor y",
  "#      presione Compile and Load (F5)",
  "#   2) Continue (F3). El resultado de main se imprime en la consola",
  "#      y lo impreso con printf queda en la memoria desde __salida.",
  "# ==============================================================",
];

const ENCABEZADO = {
  arm: [
    "@ ==============================================================",
    "@ Programa completo: se ensambla y se ejecuta tal cual.",
    "@ Emulador: CPUlator ARMv7  https://cpulator.01xz.net/?sys=arm",
    "@   1) Si el código no aparece cargado, péguelo en el editor y",
    "@      presione Compile and Load (F5)",
    "@   2) Continue (F3). Al terminar, el resultado de main queda en r0",
    "@      y lo impreso con printf, en la memoria desde __salida.",
    "@ ==============================================================",
  ],
  mips: [
    "# ==============================================================",
    "# Programa completo: se ensambla y se ejecuta tal cual.",
    "# Emulador: CPUlator MIPS  https://cpulator.01xz.net/?sys=mipsr5-spim",
    "#   (también se ejecuta en MARS y QtSpim)",
    "#   1) Si el código no aparece cargado, péguelo en el editor y",
    "#      presione Compile and Load (F5)",
    "#   2) Continue (F3). El resultado de main se imprime en la consola",
    "#      y lo impreso con printf queda en la memoria desde __salida.",
    "# ==============================================================",
  ],
  riscv: ENCABEZADO_RISCV,
};

// Final de `_start` que genera el compilador → final para el emulador.
const FINALES = {
  // svc #0 de Linux → ciclo infinito: el emulador se detiene ahí con el resultado en r0.
  arm: [
    /^([ \t]*)mov r7, #1[^\n]*\n[ \t]*svc #0[^\n]*\n_fin_programa:\n[ \t]*b _fin_programa[^\n]*$/m,
    (_, s) => [
      "_fin_programa:",
      `${s}b _fin_programa       @ fin: el resultado de main queda en r0`,
    ].join("\n"),
  ],
  // syscall 17 (solo MARS) → imprimir el resultado (1), salto de línea (11) y salir (10).
  mips: [
    /^([ \t]*)li \$v0, 17[^\n]*\n[ \t]*syscall[^\n]*$/m,
    (_, s) => [
      `${s}li $v0, 1             # print_int: muestra el resultado de main`,
      `${s}syscall`,
      `${s}li $a0, 10            # '\\n'`,
      `${s}li $v0, 11            # print_char`,
      `${s}syscall`,
      `${s}li $v0, 10            # exit`,
      `${s}syscall`,
    ].join("\n"),
  ],
  // RISC-V: la pila la pone el emulador (16 KB caería encima del código o los datos) y el
  // resultado, en lugar de ir a la palabra 0 de la RAM (en el emulador ahí está el código), se imprime.
  riscv: [
    /^([ \t]*)li sp, \d+[^\n]*\n([\s\S]*?)^([ \t]*)sw a0, 0\(zero\)[^\n]*$/m,
    (_, s, medio, s2) => `${s}# (la pila la prepara el emulador)\n${medio}${FIN_RISCV(s2)}`,
  ],
};

// Comentario de la primera línea que ya no es cierto en la versión para el emulador.
const COMENTARIOS_VIEJOS = {
  arm: /^[ \t]*@ Al terminar main se llama a exit\(r0\)[^\n]*\n/m,
  mips: /^[ \t]*# Se puede ejecutar en MARS[^\n]*\n/m,
  riscv: /^[ \t]*# Al terminar, el resultado de main queda en a0[^\n]*\n/m,
};

// Cambios de cada emulador además del final común (por destino y id del emulador).
const VARIANTES = {
  riscv: {
    venus: {
      encabezado: ENCABEZADO_VENUS,
      final: (_, s, medio, s2) => `${s}# (la pila la prepara el emulador)\n${medio}${FIN_VENUS(s2)}`,
      // Venus convierte "\\n" y "\\t" de la URL en salto de línea y tabulador, aunque estén en un
      // comentario (p. ej. printf("%d\\n")). El generador no emite cadenas, así que basta con cambiar
      // esa diagonal por una parecida.
      despues: (t) => t.replace(/\\(?=[nt])/g, "∖"),
    },
  },
  mips: {
    // SPIM empieza en su propio __start, que llama a `main`: se renombra el main del programa y
    // `_start` toma su lugar, para que se ejecute el final que imprime el resultado.
    jsspim: {
      despues: (t) => t.replace(/\bmain\b/g, "main_c").replace(/\b_start\b/g, "main"),
    },
  },
};

/** Devuelve el ensamblador listo para el emulador (`emulador` es el id de EMULADORES; sin él,
 *  CPUlator). Un destino sin emulador, o un texto que ya está preparado o tiene un formato
 *  desconocido, regresa sin cambios (salvo el ajuste propio del emulador). */
export function paraEmulador(asm, destino, emulador = "cpulator") {
  if (!asm || !FINALES[destino]) return asm;
  const v = VARIANTES[destino]?.[emulador] ?? {};
  const [patron, reemplazo] = FINALES[destino];
  let texto = asm;
  if (patron.test(asm)) {
    const cuerpo = asm.replace(patron, v.final ?? reemplazo).replace(COMENTARIOS_VIEJOS[destino], "");
    texto = `${(v.encabezado ?? ENCABEZADO[destino]).join("\n")}\n${cuerpo}`;
  }
  return v.despues && !texto.includes("main_c:") ? v.despues(texto) : texto;
}
