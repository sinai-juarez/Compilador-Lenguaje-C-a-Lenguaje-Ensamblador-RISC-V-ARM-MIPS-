import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { EMULADORES, AL_COMPILAR, MAX_URL, abrirEn, paraEmulador } from "../docs/js/emulador.js";

// Salidas reales del compilador (main.py --todos) para ejemplos/prueba1.c
const salida = (nombre) => readFileSync(new URL(`../salida/${nombre}`, import.meta.url), "utf8");

test("los tres destinos tienen emulador y CPUlator va primero", () => {
  assert.deepEqual(Object.keys(EMULADORES).sort(), ["arm", "mips", "riscv"]);
  for (const d of Object.keys(EMULADORES)) {
    assert.equal(EMULADORES[d][0].id, "cpulator", d);
    assert.ok(EMULADORES[d][0].url.startsWith("https://cpulator.01xz.net/?sys="), d);
  }
  assert.equal(EMULADORES.riscv[0].url, "https://cpulator.01xz.net/?sys=rv32-spim");
  assert.deepEqual(EMULADORES.riscv.map((e) => e.id), ["cpulator", "venus"]);
  assert.deepEqual(EMULADORES.mips.map((e) => e.id), ["cpulator", "jsspim"]);
});

test("CPUlator: el enlace lleva el código en base64 y el nombre del archivo", () => {
  const asm = salida("prueba1_riscv.s");
  const { texto, url, cargado } = abrirEn(EMULADORES.riscv[0], asm, "riscv");
  assert.ok(cargado);
  const [base, valor] = url.split("&loadasm=");
  assert.equal(base, "https://cpulator.01xz.net/?sys=rv32-spim");
  assert.doesNotMatch(valor, /[=&#]/);   // CPUlator corta la URL en "&" y "="
  const datos = unescape(valor);         // como lo lee CPUlator
  assert.match(datos, /^data:text\/plain;base64,[A-Za-z0-9+/]+=*#\/programa_riscv\.s$/);
  assert.equal(Buffer.from(datos.slice(23, datos.indexOf("#")), "base64").toString("utf8"), texto);
  assert.equal(texto, paraEmulador(asm, "riscv"));
});

test("Venus: el número de llamada va en a0 y el código en el parámetro code", () => {
  const asm = salida("prueba1_riscv.s");
  const { texto, url, cargado } = abrirEn(EMULADORES.riscv[1], asm, "riscv");
  assert.ok(cargado);
  assert.match(texto, /_ret_0:\n\s+mv a1, a0 .*\n\s+li a0, 1\n\s+ecall\n(.*\n){3}\s+li a0, 10 .*\n\s+ecall\n_fin:/);
  assert.doesNotMatch(texto, /li sp, 16384|a7/);
  assert.doesNotMatch(texto, /\\[nt]/);   // Venus cambiaría "\n" por un salto de línea
  assert.equal(new URL(url).searchParams.get("code"), texto);
  assert.equal(new URL(url).searchParams.get("override"), "true");
});

test("JsSpim: se descarga el archivo y _start toma el lugar de main", () => {
  const asm = paraEmulador(salida("prueba1_mips.asm"), "mips");   // como se muestra al compilar
  const { texto, url, cargado } = abrirEn(EMULADORES.mips[1], asm, "mips");
  assert.equal(cargado, false);
  assert.equal(url, "https://shawnzhong.com/JsSpim/");
  assert.match(texto, /^main:\n\s+jal main_c/m);
  assert.match(texto, /^main_c:/m);
  assert.doesNotMatch(texto, /\b_start\b/);
  assert.equal(paraEmulador(texto, "mips", "jsspim"), texto);
});

test("un código demasiado largo abre el emulador vacío para pegarlo", () => {
  const asm = salida("prueba1_riscv.s") + `# ${"x".repeat(MAX_URL)}\n`;
  const { url, cargado } = abrirEn(EMULADORES.riscv[0], asm, "riscv");
  assert.equal(cargado, false);
  assert.equal(url, EMULADORES.riscv[0].url);
});

test("solo ARM y MIPS se muestran ya preparados", () => {
  assert.deepEqual([...AL_COMPILAR].sort(), ["arm", "mips"]);
});

test("RISC-V: imprime el resultado en vez de guardarlo en la RAM y deja la pila al emulador", () => {
  const asm = salida("prueba1_riscv.s");
  const emu = paraEmulador(asm, "riscv");
  assert.notEqual(emu, asm);
  assert.doesNotMatch(emu, /sw a0, 0\(zero\)/);
  assert.doesNotMatch(emu, /li sp, 16384/);
  assert.doesNotMatch(emu, /palabra 0 de la RAM/);
  assert.match(emu, /_ret_0:\n\s+li a7, 1 .*\n\s+ecall\n(.*\n){3}\s+li a7, 10 .*\n\s+ecall\n_fin:/);
  assert.match(emu, /^# Emulador: CPUlator RISC-V {2}https:\/\/cpulator\.01xz\.net\/\?sys=rv32-spim$/m);
  // las llamadas siguen sin jal: es el mismo programa del procesador
  assert.match(emu, /addi ra, zero, 0 .*\n\s+beq zero, zero, main/);
  assert.ok(emu.includes(asm.slice(asm.indexOf("# ---------- función suma"))));
});

test("paraEmulador no cambia un texto ya preparado ni uno desconocido", () => {
  for (const [archivo, d] of [["prueba1_riscv.s", "riscv"], ["prueba1_arm.s", "arm"], ["prueba1_mips.asm", "mips"]]) {
    const una = paraEmulador(salida(archivo), d);
    assert.equal(paraEmulador(una, d), una, d);
  }
  assert.equal(paraEmulador("nop\n", "riscv"), "nop\n");
  assert.equal(paraEmulador("", "riscv"), "");
  assert.equal(paraEmulador("addi x1, x0, 1\n", "otro"), "addi x1, x0, 1\n");
});
