"""
Simulador del procesador RV32I del repositorio "RISC-V con Pipelining",
para probar el destino "riscv" sin Active-HDL. Imita lo que hace ese procesador:
  - solo decodifica tipo R (sin extensión M), tipo I, lw, sw y saltos condicionales;
    cualquier otra instrucción es un error (así se comprueba que el código cabe en él)
  - memoria de datos de palabras: índice = dirección(13 downto 2), ignora los 2 bits bajos
  - x28 y x29 valen siempre 0xDEADBEEF y 0xCAFEBABE; los registros arrancan con
    los mismos valores que su BancoDeRegistros (no en 0)
  - el programa termina en el salto a sí mismo (fin: beq x0, x0, fin)
"""
from compilador.ensambladores.rv32i import PALABRAS_RAM, PALABRAS_ROM
from pruebas.sim_maquina import sext, w

REGS_INICIALES = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 8, 5, 2,
                  22, 23, 24, 25, 26, 27, w(0xDEADBEEF), w(0xCAFEBABE), 30, 31]
X28, X29 = w(0xDEADBEEF), w(0xCAFEBABE)


class ErrorRiscV(Exception):
    pass


class SimRiscV:
    def __init__(self, imagen, max_pasos=30_000_000):
        if len(imagen.texto) > PALABRAS_ROM:
            raise ErrorRiscV("el programa no cabe en la ROM")
        self.rom = imagen.texto
        self.ram = [0] * PALABRAS_RAM
        datos = bytes(imagen.datos) + bytes((-len(imagen.datos)) % 4)
        for k in range(len(datos) // 4):
            self.ram[imagen.base_datos // 4 + k] = w(int.from_bytes(datos[4 * k:4 * k + 4], "little"))
        self.x = list(REGS_INICIALES)
        self.pc = 0
        self.max_pasos = max_pasos
        self.instrucciones = 0

    def ejecutar(self):
        x, ram = self.x, self.ram
        while True:
            self.instrucciones += 1
            if self.instrucciones > self.max_pasos:
                raise ErrorRiscV("demasiadas instrucciones")
            ins = self.rom[self.pc >> 2] if (self.pc >> 2) < len(self.rom) else 0x13
            opc, rd, f3 = ins & 0x7F, (ins >> 7) & 31, (ins >> 12) & 7
            rs1, rs2, f7 = (ins >> 15) & 31, (ins >> 20) & 31, ins >> 25
            a, b = x[rs1], x[rs2]
            ua, ub = a & 0xFFFFFFFF, b & 0xFFFFFFFF
            sig, res = self.pc + 4, None
            if opc in (0b0110011, 0b0010011):
                if opc == 0b0110011:
                    if f7 not in (0, 0x20):
                        raise ErrorRiscV(f"instrucción no soportada 0x{ins:08x} en 0x{self.pc:x}")
                    op2, resta = b, f7 == 0x20
                else:
                    op2, resta = sext(ins >> 20, 12), False
                    if f3 in (1, 5):
                        op2, resta = (ins >> 20) & 31, False
                    if f3 == 5:
                        resta = (ins >> 30) & 1
                sh = op2 & 31
                res = {0: lambda: a - op2 if resta and opc == 0b0110011 else a + op2,
                       1: lambda: a << sh, 2: lambda: int(a < op2),
                       3: lambda: int(ua < (op2 & 0xFFFFFFFF)), 4: lambda: a ^ op2,
                       5: lambda: a >> sh if resta else ua >> sh,
                       6: lambda: a | op2, 7: lambda: a & op2}[f3]()
            elif opc == 0b0000011 and f3 == 2:
                res = ram[((a + sext(ins >> 20, 12)) >> 2) & (PALABRAS_RAM - 1)]
            elif opc == 0b0100011 and f3 == 2:
                d = a + sext(((ins >> 25) << 5) | ((ins >> 7) & 31), 12)
                ram[(d >> 2) & (PALABRAS_RAM - 1)] = b
            elif opc == 0b1100011 and f3 in (0, 1, 4, 5, 6, 7):
                imm = sext(((ins >> 31) << 12) | (((ins >> 7) & 1) << 11) | (((ins >> 25) & 0x3F) << 5)
                           | (((ins >> 8) & 0xF) << 1), 13)
                tomar = {0: a == b, 1: a != b, 4: a < b, 5: a >= b, 6: ua < ub, 7: ua >= ub}[f3]
                if tomar:
                    if imm == 0:
                        return x[10]            # fin: beq x0, x0, fin
                    sig = self.pc + imm
            else:
                raise ErrorRiscV(f"instrucción no soportada 0x{ins:08x} en 0x{self.pc:x}")
            if res is not None and rd:
                x[rd] = w(res)
            x[28], x[29] = X28, X29
            self.pc = sig
