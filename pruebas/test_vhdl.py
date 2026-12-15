"""
Pruebas de la fase 6 (ensamblador -> código máquina -> VHDL).

  - codificación de instrucciones RISC-V, MIPS y ARM
  - para cada programa de pruebas/programas: ensambla el MIPS / ARM generado, ejecuta el
    código máquina (sim_maquina.py) y lo compara con gcc (el RISC-V está en test_riscv.py)
  - el VHDL es siempre para el procesador "RISC-V con Pipelining", elija la arquitectura que elija
    python3 -m unittest pruebas.test_vhdl -v
"""
import glob
import os
import shutil
import unittest

from compilador import compilar
from compilador.backends import arm, mips
from compilador.ensambladores import arm as ens_arm
from compilador.ensambladores import mips as ens_mips
from compilador.ensambladores.riscv import ensamblar
from pruebas.sim_maquina import SimARM32, SimMIPS32
from pruebas.test_programas import _esperado, compilar_tac

# arquitectura -> (backend, ensamblador, simulador de código máquina)
ARQ = {
    "mips": (mips, ens_mips.ensamblar, SimMIPS32),
    "arm": (arm, ens_arm.ensamblar, SimARM32),
}

PROGRAMAS = sorted(glob.glob(os.path.join(os.path.dirname(__file__), "programas", "*.c")))


class TestVHDL(unittest.TestCase):
    def test_codificaciones_riscv(self):
        ref = {"addi x1, x0, 5": 0x00500093, "add x3, x1, x2": 0x002081B3, "sw x2, 8(x1)": 0x0020A423,
               "lw x5, -12(x8)": 0xFF442283, "lui x5, 0x10010": 0x100102B7, "sub x3, x1, x2": 0x402081B3,
               "srai x5, x6, 24": 0x41835293, "mul x5, x6, x7": 0x027302B3, "ecall": 0x00000073}
        for src, esperado in ref.items():
            with self.subTest(src=src):
                self.assertEqual(ensamblar(".text\n" + src).texto[0], esperado)

    def test_codificaciones_mips(self):
        ref = {"addu $t0, $t1, $t2": 0x012A4021, "addiu $sp, $sp, -8": 0x27BDFFF8,
               "sw $ra, 4($sp)": 0xAFBF0004, "lui $t9, 0x1001": 0x3C191001, "sll $t0, $t1, 24": 0x00094600,
               "mul $t0, $t1, $t2": 0x712A4002, "div $t1, $t2": 0x012A001A, "jr $ra": 0x03E00008}
        for src, esperado in ref.items():
            with self.subTest(src=src):
                self.assertEqual(ens_mips.ensamblar(".text\n" + src).texto[0], esperado)

    def test_codificaciones_arm(self):
        ref = {"mov r0, #5": 0xE3A00005, "add r0, r1, r2": 0xE0810002, "str lr, [sp, #4]": 0xE58DE004,
               "ldr r1, [fp, #-4]": 0xE51B1004, "ldrsb r0, [fp, #-5]": 0xE15B00D5, "mul r0, r1, r2": 0xE0000291,
               "movlt r0, #1": 0xB3A00001, "bx lr": 0xE12FFF1E, "lsl r0, r1, r2": 0xE1A00211,
               "lsls r0, r0, #1": 0xE1B00080, "subhs r3, r3, r1": 0x20433001, "sxtb r0, r1": 0xE6AF0071,
               "movw r0, #0x1234": 0xE3010234, "movt r0, #0x1001": 0xE3410001, "svc #0": 0xEF000000}
        for src, esperado in ref.items():
            with self.subTest(src=src):
                self.assertEqual(ens_arm.ensamblar(".text\n" + src).texto[0], esperado)

    def test_genera_vhdl(self):
        # Sin importar la arquitectura elegida, el VHDL es para el procesador "RISC-V con Pipelining"
        ref = compilar("int main() { return 42; }", "riscv", vhdl=True)["vhdl"]
        for arq in ("riscv", "mips", "arm"):
            with self.subTest(arq=arq):
                r = compilar("int main() { return 42; }", arq, vhdl=True)
                self.assertTrue(r["ok"])
                self.assertIn("configuration cfg_Programa_Compilado", r["vhdl"])
                self.assertIn("use entity work.Procesador(Structural)", r["vhdl"])
                self.assertEqual(r["vhdl"], ref)

    def test_arm_y_mips_sin_lugar_en_la_rom(self):
        # El programa no cabe en la ROM de 1024 palabras: ARM y MIPS compilan con un aviso y sin VHDL
        ruta = os.path.join(os.path.dirname(__file__), "programas", "13_ciclo_largo.c")
        with open(ruta, encoding="utf-8") as f:
            codigo = f.read()
        for arq in ("mips", "arm"):
            with self.subTest(arq=arq):
                r = compilar(codigo, arq, vhdl=True)
                self.assertTrue(r["ok"])
                self.assertIsNone(r["vhdl"])
                self.assertTrue(any("no se generó el VHDL" in a["mensaje"] for a in r["avisos"]))

    def test_arm_push_pop_rechazados(self):
        from compilador.errores import ErrorCompilacion
        with self.assertRaises(ErrorCompilacion) as ctx:
            ens_arm.ensamblar(".text\npush {fp, lr}")
        self.assertIn("no está soportado", ctx.exception.mensaje)


def _crear(ruta, arq):
    def prueba(self):
        backend, ens, sim_maquina = ARQ[arq]
        img = ens(backend.generar(compilar_tac(ruta)))
        self.assertEqual(sim_maquina(img).ejecutar() & 0xFF, _esperado(ruta))
    return prueba


if shutil.which("gcc"):
    for _r in PROGRAMAS:
        _b = os.path.splitext(os.path.basename(_r))[0]
        for _arq in ARQ:
            setattr(TestVHDL, f"test_{_b}_{_arq}_codigo_maquina", _crear(_r, _arq))

if __name__ == "__main__":
    unittest.main()
