"""
Genera docs/data/ejemplos-ruta.json: cuántas instrucciones de cada tipo ejecuta cada ejemplo en el
procesador RISC-V con Pipelining. La galería de ejemplos lo usa para dibujar qué partes de la ruta de
datos (ALU, memoria de datos, comparador de saltos) usa cada programa.

Compila cada programa de docs/data/ejemplos.json a RISC-V, lo ensambla y lo ejecuta en
pruebas/sim_riscv.py. El simulador lee la ROM una vez por instrucción ejecutada, así que basta con
envolver la ROM en una lista que cuente esas lecturas.

    python3 herramientas/ruta_ejemplos.py
"""
import json
import re
import os
import sys

RAIZ = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, RAIZ)

from compilador import compilar  # noqa: E402
from compilador.ensambladores.rv32i import ensamblar  # noqa: E402
from compilador.errores import ErrorCompilacion  # noqa: E402
from pruebas import sim_riscv  # noqa: E402

TIPOS = {0b0110011: "alu_r", 0b0010011: "alu_i", 0b0000011: "lw", 0b0100011: "sw", 0b1100011: "salto"}


class RomContada(list):
    """Lista de palabras de la ROM que cuenta cuántas veces se lee cada dirección."""

    def __init__(self, palabras):
        super().__init__(palabras)
        self.lecturas = [0] * len(palabras)

    def __getitem__(self, i):
        self.lecturas[i] += 1
        return super().__getitem__(i)


def medir(codigo):
    r = compilar(codigo, "riscv", vhdl=False)
    if not r["ok"]:
        raise RuntimeError(r["error"]["texto"])
    try:
        img = ensamblar(r["ensamblador"])
    except ErrorCompilacion as e:
        # 13_ciclo_largo no cabe en la ROM a propósito: el ensamblador lo rechaza y no se ejecuta.
        m = re.search(r"ocupa (\d+) instrucciones", e.mensaje)
        return {"cabe_en_rom": False, "palabras_rom": int(m.group(1)) if m else None, "mensaje": e.mensaje}
    sim = sim_riscv.SimRiscV(img)
    sim.rom = rom = RomContada(img.texto)
    resultado = sim.ejecutar()
    cuentas = dict.fromkeys(TIPOS.values(), 0)
    for palabra, veces in zip(rom, rom.lecturas):
        cuentas[TIPOS[palabra & 0x7F]] += veces
    return {
        "resultado": resultado,
        "palabras_rom": len(img.texto),
        "cabe_en_rom": True,
        "ejecutadas": sum(rom.lecturas),
        **cuentas,
    }


def main():
    with open(os.path.join(RAIZ, "docs", "data", "ejemplos.json"), encoding="utf-8") as f:
        ejemplos = json.load(f)
    salida = {nombre: medir(codigo) for nombre, codigo in ejemplos.items()}
    ruta = os.path.join(RAIZ, "docs", "data", "ejemplos-ruta.json")
    with open(ruta, "w", encoding="utf-8") as f:
        json.dump(salida, f, ensure_ascii=False, indent=1)
    for nombre, m in salida.items():
        if not m["cabe_en_rom"]:
            print(f"{nombre:24} NO CABE: {m['palabras_rom']} instrucciones")
            continue
        print(f"{nombre:24} x10={m['resultado']:<6} ejecutadas={m['ejecutadas']:<9} "
              f"R={m['alu_r']:<7} I={m['alu_i']:<7} lw={m['lw']:<7} sw={m['sw']:<7} saltos={m['salto']:<7} "
              f"rom={m['palabras_rom']}")


if __name__ == "__main__":
    main()
