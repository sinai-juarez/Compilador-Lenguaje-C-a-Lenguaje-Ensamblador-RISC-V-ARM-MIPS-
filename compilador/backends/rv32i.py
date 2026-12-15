"""
FASE 5a: TAC -> ensamblador RISC-V para el procesador del repositorio
"RISC-V con Pipelining" (RV32I: solo tipo R, tipo I, lw/sw y saltos condicionales).
Es el destino "riscv" del compilador.

Se parte del generador RISC-V general de riscv.py (mismo marco de pila, mismos
registros) y solo cambia lo que ese procesador no tiene:

  * Llamadas sin jal/jalr.  Cada llamada tiene un número; antes de saltar a la
    función se deja ese número en ra:
            addi ra, zero, 3          # llamada número 3
            beq  zero, zero, doble    # salto incondicional
        _ret_3:
    Al terminar, la función salta a su tabla de regreso, que compara ra con
    cada llamada que se le hace:
        _regreso_doble:
            addi t6, zero, 3
            beq  ra, t6, _ret_3
            ...
    ra se guarda en la pila en el prólogo, así que la recursión funciona igual.

  * Multiplicación, división y residuo (no hay extensión M): rutinas __mul y
    __divmod hechas con sumas, restas y corrimientos, llamadas de la misma forma.

  * char (la memoria solo maneja palabras): se lee la palabra completa y se
    extrae el byte con corrimientos; para escribir se limpia el byte con una
    máscara y se pone el nuevo.  Usa s2..s5 (el compilador no los ocupa).

  * Inicio y fin (no hay ecall):
        _start:  li sp, 0x4000 ; llamada a main
                 sw a0, 0(zero)        # el resultado queda en la palabra 0 de la RAM
        _fin:    beq zero, zero, _fin  # se queda aquí, como el Collatz del repositorio

  * x28 y x29 son constantes en ese procesador: el código nunca los usa.
"""
from compilador.backends.riscv import RiscV
from compilador.ensambladores.rv32i import TOPE_PILA
from compilador.errores import ErrorCompilacion


class RV32IBasico(RiscV):
    nombre = "RISC-V (RV32I)"

    def __init__(self, tac):
        super().__init__(tac)
        self.sitios = {}          # función -> [números de llamada]
        self.n_llamadas = 0

    def encabezado(self):
        self.coment("Generado por el compilador C -> RISC-V (RV32I sin jal, jalr, lui, ecall ni mul/div)")
        self.coment("Para el procesador segmentado del repositorio 'RISC-V con Pipelining'.")
        self.coment("Al terminar, el resultado de main queda en a0 (x10) y en la palabra 0 de la RAM.")
        self.emitir()

    def seccion_texto(self):
        self.emitir(".text")
        self.emitir(".globl _start")
        self.etiqueta("_start")
        self.emitir(f"li sp, {TOPE_PILA}          # pila: final de la RAM (16 KB)")
        self.llamar("main")
        self.emitir("sw a0, 0(zero)        # resultado de main -> palabra 0 de la RAM")
        self.etiqueta("_fin")
        self.emitir("beq zero, zero, _fin  # fin del programa: se queda aquí")

    # ----- llamadas y regreso -----
    def llamar(self, nombre):
        k = self.n_llamadas
        self.n_llamadas += 1
        if k > 2047:
            raise ErrorCompilacion("Generación", "el programa tiene más de 2048 llamadas a funciones")
        self.sitios.setdefault(nombre, []).append(k)
        self.emitir(f"addi ra, zero, {k}       # llamada número {k}")
        self.emitir(f"beq zero, zero, {nombre}")
        self.etiqueta(f"_ret_{k}")

    def epilogo(self):
        self.emitir("addi sp, s0, -8")
        self.emitir("lw ra, 4(sp)")
        self.emitir("lw s0, 0(sp)")
        self.emitir("addi sp, sp, 8")
        self.emitir(f"beq zero, zero, _regreso_{self.f.nombre}")

    def tabla_regreso(self, nombre):
        self.etiqueta(f"_regreso_{nombre}")
        sitios = self.sitios.get(nombre, [])
        if len(sitios) == 1:
            self.emitir(f"beq zero, zero, _ret_{sitios[0]}")
            return
        for k in sitios:
            self.emitir(f"addi t6, zero, {k}")
            self.emitir(f"beq ra, t6, _ret_{k}")
        self.emitir("beq zero, zero, _fin")

    def rutinas_auxiliares(self):
        # Las rutinas se escriben al final; para entonces ya se conocen todas las llamadas.
        if "__mul" in self.sitios:
            self.rutina_mul()
        if "__divmod" in self.sitios:
            self.rutina_divmod()
        self.emitir()
        self.coment("---------- tablas de regreso (en lugar de jalr) ----------")
        for f in self.tac.funciones:
            self.tabla_regreso(f.nombre)
        for r in ("__mul", "__divmod"):
            if r in self.sitios:
                self.tabla_regreso(r)

    def rutina_mul(self):
        self.emitir()
        self.coment("---------- __mul: a0 = a0 * a1 (sumas y corrimientos) ----------")
        self.etiqueta("__mul")
        for ins in ["addi t0, zero, 0", "_mul_ciclo:", "beq a1, zero, _mul_fin", "andi t5, a1, 1",
                    "beq t5, zero, _mul_sig", "add t0, t0, a0", "_mul_sig:", "slli a0, a0, 1",
                    "srli a1, a1, 1", "beq zero, zero, _mul_ciclo", "_mul_fin:", "addi a0, t0, 0",
                    "beq zero, zero, _regreso___mul"]:
            self.etiqueta(ins[:-1]) if ins.endswith(":") else self.emitir(ins)

    def rutina_divmod(self):
        self.emitir()
        self.coment("---------- __divmod: a0 = a0 / a1, a1 = a0 % a1 (como en C) ----------")
        self.etiqueta("__divmod")
        for ins in ["slt a2, a0, zero        # ¿dividendo negativo?",
                    "slt a3, a1, zero        # ¿divisor negativo?",
                    "beq a2, zero, _dm_a", "sub a0, zero, a0", "_dm_a:",
                    "beq a3, zero, _dm_b", "sub a1, zero, a1", "_dm_b:",
                    "addi t0, zero, 0        # cociente", "addi t1, zero, 0        # residuo",
                    "addi t2, zero, 32       # 32 bits",
                    "_dm_ciclo:", "slli t1, t1, 1", "srli t5, a0, 31", "or t1, t1, t5", "slli a0, a0, 1",
                    "slli t0, t0, 1", "bltu t1, a1, _dm_sig", "sub t1, t1, a1", "ori t0, t0, 1",
                    "_dm_sig:", "addi t2, t2, -1", "bne t2, zero, _dm_ciclo",
                    "xor a3, a3, a2          # signo del cociente", "beq a3, zero, _dm_c", "sub t0, zero, t0",
                    "_dm_c:", "beq a2, zero, _dm_r   # el residuo lleva el signo del dividendo", "sub t1, zero, t1",
                    "_dm_r:", "addi a0, t0, 0", "addi a1, t1, 0", "beq zero, zero, _regreso___divmod"]:
            self.etiqueta(ins[:-1]) if ins.endswith(":") else self.emitir(ins)

    # ----- operaciones -----
    def op_binaria(self, o, rd, ra, rb):
        if o in ("*", "/", "%"):
            self.emitir(f"addi a0, {ra}, 0")
            self.emitir(f"addi a1, {rb}, 0")
            self.llamar("__mul" if o == "*" else "__divmod")
            self.emitir(f"addi {rd}, {'a1' if o == '%' else 'a0'}, 0")
        else:
            super().op_binaria(o, rd, ra, rb)

    def op_inmediato(self, o, rd, ra, v):
        if o == "*" and v > 0 and v & (v - 1) == 0:          # por potencia de 2: corrimiento
            self.emitir(f"slli {rd}, {ra}, {v.bit_length() - 1}")
            return True
        return super().op_inmediato(o, rd, ra, v)

    # ----- bytes con memoria de palabras -----
    def leer_byte(self, rd, rdir):
        for ins in [f"andi s2, {rdir}, -4", "lw s3, 0(s2)", f"andi s4, {rdir}, 3", "slli s4, s4, 3",
                    "srl s3, s3, s4", "slli s3, s3, 24", f"srai {rd}, s3, 24"]:
            self.emitir(ins)

    def escribir_byte(self, rs, rdir):
        for ins in [f"andi s2, {rdir}, -4", "lw s3, 0(s2)", f"andi s4, {rdir}, 3", "slli s4, s4, 3",
                    "addi s5, zero, 255", "sll s5, s5, s4", "xori s5, s5, -1", "and s3, s3, s5",
                    f"andi s5, {rs}, 255", "sll s5, s5, s4", "or s3, s3, s5", "sw s3, 0(s2)"]:
            self.emitir(ins)

    def cargar_pila(self, reg, off, byte):
        if byte:
            self.dir_pila("t6", off)
            self.leer_byte(reg, "t6")
        else:
            super().cargar_pila(reg, off, False)

    def guardar_pila(self, reg, off, byte):
        if byte:
            self.dir_pila("t6", off)
            self.escribir_byte(reg, "t6")
        else:
            super().guardar_pila(reg, off, False)

    def cargar_global(self, reg, nombre, byte):
        self.emitir(f"la t6, {nombre}")
        if byte:
            self.leer_byte(reg, "t6")
        else:
            self.emitir(f"lw {reg}, 0(t6)")

    def guardar_global(self, reg, nombre, byte):
        self.emitir(f"la t6, {nombre}")
        if byte:
            self.escribir_byte(reg, "t6")
        else:
            self.emitir(f"sw {reg}, 0(t6)")

    def leer_mem(self, rd, rdir, tam):
        if tam == 1:
            self.leer_byte(rd, rdir)
        else:
            self.emitir(f"lw {rd}, 0({rdir})")

    def escribir_mem(self, rs, rdir, tam):
        if tam == 1:
            self.escribir_byte(rs, rdir)
        else:
            self.emitir(f"sw {rs}, 0({rdir})")


def generar(tac) -> str:
    return RV32IBasico(tac).generar()
