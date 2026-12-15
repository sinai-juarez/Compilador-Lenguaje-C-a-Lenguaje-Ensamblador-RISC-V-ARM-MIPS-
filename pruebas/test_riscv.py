"""
Pruebas del destino "riscv" (procesador RV32I del repositorio "RISC-V con Pipelining").

Para cada programa de pruebas/programas y de ejemplos/:
  - compila a RISC-V y ensambla (el ensamblador rechaza cualquier instrucción
    que ese procesador no tenga)
  - lo ejecuta en sim_riscv.py (mismo conjunto de instrucciones, memoria y registros
    que ese procesador) y compara con gcc
  - revisa que el VHDL tenga la ROM, la RAM, el testbench y la configuration
Si la variable RUTA_RISCV_PIPELINE apunta a la carpeta src/ de ese repositorio y hay GHDL,
también simula el VHDL con su Procesador.vhd real.
    python3 -m unittest pruebas.test_riscv -v
"""
import glob
import os
import re
import shutil
import subprocess
import tempfile
import unittest

from compilador import compilar
from compilador.ensambladores.rv32i import ensamblar, pasos_constante
from compilador.errores import ErrorCompilacion
from pruebas.sim_riscv import SimRiscV
from pruebas.test_programas import _esperado

AQUI = os.path.dirname(__file__)
PROGRAMAS = sorted(glob.glob(os.path.join(AQUI, "programas", "*.c")))
EJEMPLOS = sorted(glob.glob(os.path.join(AQUI, "..", "ejemplos", "*.c")))

# Archivos del repositorio en el orden de su compile.do
ARCHIVOS_REPO = ["1_Fetch/PC", "1_Fetch/SumadorPC", "1_Fetch/MemoriaInstrucciones",
                 "2_Decode/UnidadDeControl", "2_Decode/BancoDeRegistros", "2_Decode/Mux_imm_rd",
                 "2_Decode/Inmediato", "3_Execute/Mux_de_unidad_de_control", "3_Execute/ALU",
                 "4_Memory/MemoriaDeDatos", "5_WriteBack/Mux_alu2reg", "6_Branch/ExtensionSalto",
                 "6_Branch/ComparadorSalto", "7_Riesgos/Reg_IF_ID", "7_Riesgos/Reg_ID_EX",
                 "7_Riesgos/Reg_EX_MEM", "7_Riesgos/Reg_MEM_WB", "7_Riesgos/Mux_siguiente_pc",
                 "7_Riesgos/Compuerta_flush", "7_Riesgos/Mux_forward_id", "7_Riesgos/Mux_forward",
                 "7_Riesgos/Mux_burbuja", "7_Riesgos/UnidadForwarding", "7_Riesgos/UnidadRiesgos",
                 "Procesador"]

PERMITIDOS = {0b0110011, 0b0010011, 0b0000011, 0b0100011, 0b1100011}


# Programas que a propósito son más grandes que la ROM de 1024 palabras
NO_CABEN = {"13_ciclo_largo"}


def leer(ruta):
    with open(ruta, encoding="utf-8") as f:
        return f.read()


def ejecutar(ruta):
    r = compilar(leer(ruta), "riscv", vhdl=True)
    if not r["ok"]:
        raise AssertionError(r["error"]["texto"])
    img = ensamblar(r["ensamblador"])
    return r, img, SimRiscV(img).ejecutar()


class TestRiscV(unittest.TestCase):
    def test_constantes_sin_lui(self):
        for v in (0, 5, -1, 2047, -2048, 2048, 16384, 100000, -5000, 0x10010000, -2**31, 2**31 - 1, 0x7FF7FF):
            r = 0
            for op, imm in pasos_constante(v):
                r = imm if op == "addi0" else (r + imm if op == "addi" else r << 11)
            self.assertEqual(r & 0xFFFFFFFF, v & 0xFFFFFFFF, v)

    def test_rechaza_instrucciones_que_no_existen(self):
        for ins in ("mul t0, t1, t2", "jal ra, x", "ret", "lui t0, 5", "ecall", "lb t0, 0(t1)", "sb t0, 0(t1)"):
            with self.subTest(ins=ins), self.assertRaises(ErrorCompilacion):
                ensamblar(".text\nx:\n" + ins)

    def test_programa_muy_grande(self):
        with self.assertRaises(ErrorCompilacion):
            ensamblar(".text\n" + "addi t0, t0, 1\n" * 1025)

    def test_vhdl(self):
        r = compilar("int main(){ return 42; }", "riscv", vhdl=True)
        self.assertTrue(r["ok"])
        for parte in ("package Programa_Compilado_pkg", "entity ROM_Programa", "entity RAM_Programa",
                      "entity tb_Programa_Compilado", "configuration cfg_Programa_Compilado",
                      "use entity work.Procesador(Structural)"):
            self.assertIn(parte, r["vhdl"])
        self.assertNotIn("entity Procesador", r["vhdl"])     # su procesador no se toca
        self.assertTrue(r["vhdl"].isascii())


def _crear(ruta):
    def prueba(self):
        if os.path.splitext(os.path.basename(ruta))[0] in NO_CABEN:
            r = compilar(leer(ruta), "riscv", vhdl=True)
            self.assertFalse(r["ok"])
            self.assertIn("la ROM del procesador tiene 1024", r["error"]["mensaje"])
            return
        r, img, a0 = ejecutar(ruta)
        for p in img.texto:
            self.assertIn(p & 0x7F, PERMITIDOS, f"0x{p:08x}")
        self.assertEqual(a0 & 0xFF, _esperado(ruta))
    return prueba


if shutil.which("gcc"):
    for _r in PROGRAMAS + EJEMPLOS:
        _b = os.path.splitext(os.path.basename(_r))[0]
        setattr(TestRiscV, f"test_{_b}", _crear(_r))


REPO = os.environ.get("RUTA_RISCV_PIPELINE")


@unittest.skipUnless(REPO and shutil.which("ghdl") and shutil.which("gcc"),
                     "define RUTA_RISCV_PIPELINE=<repo>/RISCV_Pipeline/RISCV_Pipeline/src para simular su VHDL")
class TestProcesadorDelRepositorio(unittest.TestCase):
    def simular(self, ruta):
        r = compilar(leer(ruta), "riscv", vhdl=True)
        with tempfile.TemporaryDirectory() as d:
            for f in ARCHIVOS_REPO:
                subprocess.run(["ghdl", "-a", "--std=93c", "-fsynopsys", f"--workdir={d}",
                                os.path.join(REPO, f + ".vhd")], check=True, capture_output=True)
            prog = os.path.join(d, "programa.vhd")
            with open(prog, "w") as fh:
                fh.write(r["vhdl"])
            subprocess.run(["ghdl", "-a", "--std=93c", "-fsynopsys", f"--workdir={d}", prog], check=True)
            subprocess.run(["ghdl", "-e", "--std=93c", "-fsynopsys", f"--workdir={d}", "cfg_Programa_Compilado"],
                           check=True, cwd=d)
            s = subprocess.run(["ghdl", "-r", "--std=93c", "-fsynopsys", f"--workdir={d}", "cfg_Programa_Compilado"],
                               capture_output=True, text=True, cwd=d)
        m = re.search(r"Resultado de main \(a0\) = (-?\d+)", s.stdout + s.stderr)
        self.assertIsNotNone(m, s.stdout + s.stderr)
        return int(m.group(1))

    def test_programas(self):
        for ruta in PROGRAMAS + EJEMPLOS:
            if os.path.splitext(os.path.basename(ruta))[0] in NO_CABEN:
                continue
            with self.subTest(programa=os.path.basename(ruta)):
                self.assertEqual(self.simular(ruta) & 0xFF, _esperado(ruta))


if __name__ == "__main__":
    unittest.main()
