"""
Ensamblador del destino "riscv": procesador RV32I del repositorio "RISC-V con Pipelining"
(github.com/adrianarias2005-toexee/RISC-V-con-Pipelining).

Ese procesador solo decodifica 5 opcodes:
  tipo R   add sub sll slt sltu xor srl sra or and
  tipo I   addi slti sltiu xori ori andi slli srli srai
  carga    lw          (solo palabras completas)
  almacén  sw          (solo palabras completas)
  saltos   beq bne blt bge bltu bgeu
No existen jal, jalr, lui, auipc, ecall ni la extensión M. Este ensamblador
rechaza cualquier otra instrucción, así que todo lo que produce corre en él.

Pseudo-instrucciones (todas se expanden a instrucciones de la lista de arriba):
  li / la   constante de hasta 12 bits: addi rd, x0, v
            constante mayor: addi + slli + addi (sin lui), hasta 5 instrucciones
  j L       beq x0, x0, L
  mv not neg seqz snez sltz sgtz nop beqz bnez bltz bgez blez bgtz bgt ble bgtu bleu

Mapa de memoria del programa:
  0x00000000  instrucciones (ROM de 1024 palabras)
  0x00000000  palabra 0 de la RAM: ahí se deja el resultado de main al terminar
  0x00000100  datos globales (.data)
  0x00004000  tope de la pila (la RAM tiene 4096 palabras = 16 KB)
"""
from compilador.ensambladores.riscv import (ALMACEN, CARGAS, DESPLAZ_I, OP_IMM, PSEUDO_SALTOS, SALTOS,
                                            TIPO_I_ALU, TIPO_R, EnsambladorRiscV, i_tipo)

PALABRAS_ROM = 1024
PALABRAS_RAM = 4096
BASE_DATOS = 0x100
TOPE_PILA = 4 * PALABRAS_RAM          # 0x4000

TIPO_R_BASICO = {k: v for k, v in TIPO_R.items() if v[0] != 0x01}     # sin mul/div/rem
PSEUDO_SIMPLES = {"nop", "mv", "not", "neg", "seqz", "snez", "sltz", "sgtz"}


def pasos_constante(v):
    """Instrucciones (mnemónico, inmediato) que dejan v en un registro sin usar lui:
         v = (a << 22) + (b << 11) + c     con a de 10 bits con signo y b, c en 0..2047
    """
    v &= 0xFFFFFFFF
    if v >= 0x80000000:
        v -= 1 << 32
    if -2048 <= v <= 2047:
        return [("addi0", v)]
    a, b, c = v >> 22, (v >> 11) & 0x7FF, v & 0x7FF
    pasos = []
    if a:
        pasos += [("addi0", a), ("slli", 11)]
        if b:
            pasos.append(("addi", b))
    else:
        pasos.append(("addi0", b))
    pasos.append(("slli", 11))
    if c:
        pasos.append(("addi", c))
    return pasos


class EnsambladorRV32I(EnsambladorRiscV):
    arquitectura = "riscv"
    BASE_DATOS = BASE_DATOS

    def __init__(self):
        super().__init__()
        self.total_palabras = 0
        self.tam_la = {}          # línea -> palabras reservadas en la 1ª pasada
        self.revisado = False

    def no_existe(self, m, ln):
        self.error(f"la instrucción '{m}' no existe en el procesador RISC-V con Pipelining "
                   f"(solo tipo R, tipo I, lw/sw y saltos condicionales)", ln)

    # ----- 1ª pasada -----
    def tamano(self, mnem, ops, linea):
        if mnem == "li":
            self.numero_ops(ops, 2, mnem, linea)
            try:
                n = len(pasos_constante(int(ops[1], 0)))
            except ValueError:
                self.error(f"'li' requiere un número, recibió '{ops[1]}'", linea)
        elif mnem == "la":
            self.numero_ops(ops, 2, mnem, linea)
            nombre = ops[1].strip()
            n = len(pasos_constante(self.simbolos[nombre])) if nombre in self.simbolos else 5
            self.tam_la[linea] = n
        else:
            n = 1
        self.total_palabras += n
        return n

    # ----- 2ª pasada -----
    def codificar(self, m, o, pc, ln):
        if not self.revisado:
            self.revisado = True
            if self.total_palabras > PALABRAS_ROM:
                self.error(f"el programa ocupa {self.total_palabras} instrucciones y la ROM del "
                           f"procesador tiene {PALABRAS_ROM}", 0)
        if m in ("li", "la"):
            v = int(o[1], 0) if m == "li" else self.valor(o[1], ln)
            rd = self.reg(o[0], ln)
            palabras = []
            for op, imm in pasos_constante(v):
                if op == "addi0":
                    palabras.append(i_tipo(imm, 0, 0, rd, OP_IMM))
                elif op == "addi":
                    palabras.append(i_tipo(imm, rd, 0, rd, OP_IMM))
                else:
                    palabras.append(i_tipo(imm, rd, 1, rd, OP_IMM))      # slli rd, rd, 11
            if m == "la":                      # mismo tamaño que en la 1ª pasada
                palabras += [i_tipo(0, 0, 0, 0, OP_IMM)] * (self.tam_la[ln] - len(palabras))
            return palabras
        if m == "j":
            self.numero_ops(o, 1, m, ln)
            return super().codificar("beq", ["zero", "zero", o[0]], pc, ln)
        if m in CARGAS or m in ALMACEN:
            if m not in ("lw", "sw"):
                self.error(f"'{m}' no existe en el procesador RISC-V con Pipelining: su memoria solo "
                           f"lee y escribe palabras completas (lw / sw)", ln)
            return super().codificar(m, o, pc, ln)
        if (m in TIPO_R_BASICO or m in TIPO_I_ALU or m in DESPLAZ_I or m in SALTOS
                or m in PSEUDO_SALTOS or m in PSEUDO_SIMPLES):
            return super().codificar(m, o, pc, ln)
        if m in TIPO_R or m in ("lui", "auipc", "jal", "jalr", "ecall", "ebreak", "call", "ret", "jr"):
            self.no_existe(m, ln)
        return super().codificar(m, o, pc, ln)     # instrucción desconocida: mismo error de siempre


def ensamblar(asm: str):
    return EnsambladorRV32I().ensamblar(asm)
