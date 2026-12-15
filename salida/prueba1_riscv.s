    # Generado por el compilador C -> RISC-V (RV32I sin jal, jalr, lui, ecall ni mul/div)
    # Para el procesador segmentado del repositorio 'RISC-V con Pipelining'.
    # Al terminar, el resultado de main queda en a0 (x10) y en la palabra 0 de la RAM.

    .text
    .globl _start
_start:
    li sp, 16384          # pila: final de la RAM (16 KB)
    addi ra, zero, 0       # llamada número 0
    beq zero, zero, main
_ret_0:
    sw a0, 0(zero)        # resultado de main -> palabra 0 de la RAM
_fin:
    beq zero, zero, _fin  # fin del programa: se queda aquí

    # ---------- función suma ----------
    .globl suma
suma:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -24
    # parámetro a <- a0
    sw a0, -12(s0)
    # parámetro b <- a1
    sw a1, -16(s0)
    # t1 = a + b
    lw t1, -12(s0)
    lw t2, -16(s0)
    add t0, t1, t2
    sw t0, -20(s0)
    # return t1
    lw a0, -20(s0)
_fin_suma:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_suma

    # ---------- función main ----------
    .globl main
main:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -40
    # x = 5
    li t0, 5
    sw t0, -12(s0)
    # y = 10
    li t0, 10
    sw t0, -16(s0)
    # t1 = x <= y
    lw t1, -12(s0)
    lw t2, -16(s0)
    slt t0, t2, t1
    xori t0, t0, 1
    sw t0, -20(s0)
    # ifFalse t1 goto L2
    lw t0, -20(s0)
    beqz t0, _L2
    # t2 = x
    lw t0, -12(s0)
    sw t0, -24(s0)
    # t3 = y
    lw t0, -16(s0)
    sw t0, -28(s0)
    # t4 = call suma(t2, t3)
    lw a0, -24(s0)
    lw a1, -28(s0)
    addi ra, zero, 1       # llamada número 1
    beq zero, zero, suma
_ret_1:
    sw a0, -32(s0)
    # x = t4
    lw t0, -32(s0)
    sw t0, -12(s0)
_L2:
    # return x
    lw a0, -12(s0)
_fin_main:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_main

    # ---------- tablas de regreso (en lugar de jalr) ----------
_regreso_suma:
    beq zero, zero, _ret_1
_regreso_main:
    beq zero, zero, _ret_0
