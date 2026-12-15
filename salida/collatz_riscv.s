    # Generado por el compilador C -> RISC-V (RV32I sin jal, jalr, lui, ecall ni mul/div)
    # Para el procesador segmentado del repositorio 'RISC-V con Pipelining'.
    # Al terminar, el resultado de main queda en a0 (x10) y en la palabra 0 de la RAM.

    .data
    .align 2
__salida:
    .space 1024
    .align 2
__n_salida:
    .space 4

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

    # ---------- función pasos_collatz ----------
    .globl pasos_collatz
pasos_collatz:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -56
    # parámetro n <- a0
    sw a0, -12(s0)
    # pasos = 0
    li t0, 0
    sw t0, -16(s0)
_L1:
    # t1 = n != 1
    lw t1, -12(s0)
    li t2, 1
    sub t0, t1, t2
    snez t0, t0
    sw t0, -20(s0)
    # ifFalse t1 goto L2
    lw t0, -20(s0)
    beqz t0, _L2
    # t2 = n % 2
    lw t1, -12(s0)
    li t2, 2
    addi a0, t1, 0
    addi a1, t2, 0
    addi ra, zero, 1       # llamada número 1
    beq zero, zero, __divmod
_ret_1:
    addi t0, a1, 0
    sw t0, -24(s0)
    # t3 = t2 == 0
    lw t1, -24(s0)
    li t2, 0
    sub t0, t1, t2
    seqz t0, t0
    sw t0, -28(s0)
    # ifFalse t3 goto L3
    lw t0, -28(s0)
    beqz t0, _L3
    # t4 = n / 2
    lw t1, -12(s0)
    li t2, 2
    addi a0, t1, 0
    addi a1, t2, 0
    addi ra, zero, 2       # llamada número 2
    beq zero, zero, __divmod
_ret_2:
    addi t0, a0, 0
    sw t0, -32(s0)
    # n = t4
    lw t0, -32(s0)
    sw t0, -12(s0)
    # goto L4
    j _L4
_L3:
    # t5 = 3 * n
    li t1, 3
    lw t2, -12(s0)
    addi a0, t1, 0
    addi a1, t2, 0
    addi ra, zero, 3       # llamada número 3
    beq zero, zero, __mul
_ret_3:
    addi t0, a0, 0
    sw t0, -36(s0)
    # t6 = t5 + 1
    lw t1, -36(s0)
    addi t0, t1, 1
    sw t0, -40(s0)
    # n = t6
    lw t0, -40(s0)
    sw t0, -12(s0)
_L4:
    # t7 = pasos + 1
    lw t1, -16(s0)
    addi t0, t1, 1
    sw t0, -44(s0)
    # pasos = t7
    lw t0, -44(s0)
    sw t0, -16(s0)
    # goto L1
    j _L1
_L2:
    # return pasos
    lw a0, -16(s0)
_fin_pasos_collatz:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_pasos_collatz

    # ---------- función main ----------
    .globl main
main:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -56
    # n = 27
    li t0, 27
    sw t0, -12(s0)
    # t1 = call pasos_collatz(n)
    lw a0, -12(s0)
    addi ra, zero, 4       # llamada número 4
    beq zero, zero, pasos_collatz
_ret_4:
    sw a0, -20(s0)
    # p = t1
    lw t0, -20(s0)
    sw t0, -16(s0)
    # t2 = &__salida
    la t0, __salida
    sw t0, -24(s0)
    # t3 = __n_salida
    la t6, __n_salida
    lw t0, 0(t6)
    sw t0, -28(s0)
    # t4 = __n_salida + 1
    la t6, __n_salida
    lw t1, 0(t6)
    addi t0, t1, 1
    sw t0, -32(s0)
    # __n_salida = t4
    lw t0, -32(s0)
    la t6, __n_salida
    sw t0, 0(t6)
    # t5 = t3 & 255
    lw t1, -28(s0)
    andi t0, t1, 255
    sw t0, -36(s0)
    # t6 = t5 * 4
    lw t1, -36(s0)
    slli t0, t1, 2
    sw t0, -40(s0)
    # t7 = t2 + t6
    lw t1, -24(s0)
    lw t2, -40(s0)
    add t0, t1, t2
    sw t0, -44(s0)
    # *t7 = p
    lw t1, -44(s0)
    lw t2, -16(s0)
    sw t2, 0(t1)
    # return p
    lw a0, -16(s0)
_fin_main:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_main

    # ---------- __mul: a0 = a0 * a1 (sumas y corrimientos) ----------
__mul:
    addi t0, zero, 0
_mul_ciclo:
    beq a1, zero, _mul_fin
    andi t5, a1, 1
    beq t5, zero, _mul_sig
    add t0, t0, a0
_mul_sig:
    slli a0, a0, 1
    srli a1, a1, 1
    beq zero, zero, _mul_ciclo
_mul_fin:
    addi a0, t0, 0
    beq zero, zero, _regreso___mul

    # ---------- __divmod: a0 = a0 / a1, a1 = a0 % a1 (como en C) ----------
__divmod:
    slt a2, a0, zero        # ¿dividendo negativo?
    slt a3, a1, zero        # ¿divisor negativo?
    beq a2, zero, _dm_a
    sub a0, zero, a0
_dm_a:
    beq a3, zero, _dm_b
    sub a1, zero, a1
_dm_b:
    addi t0, zero, 0        # cociente
    addi t1, zero, 0        # residuo
    addi t2, zero, 32       # 32 bits
_dm_ciclo:
    slli t1, t1, 1
    srli t5, a0, 31
    or t1, t1, t5
    slli a0, a0, 1
    slli t0, t0, 1
    bltu t1, a1, _dm_sig
    sub t1, t1, a1
    ori t0, t0, 1
_dm_sig:
    addi t2, t2, -1
    bne t2, zero, _dm_ciclo
    xor a3, a3, a2          # signo del cociente
    beq a3, zero, _dm_c
    sub t0, zero, t0
_dm_c:
    beq a2, zero, _dm_r   # el residuo lleva el signo del dividendo
    sub t1, zero, t1
_dm_r:
    addi a0, t0, 0
    addi a1, t1, 0
    beq zero, zero, _regreso___divmod

    # ---------- tablas de regreso (en lugar de jalr) ----------
_regreso_pasos_collatz:
    beq zero, zero, _ret_4
_regreso_main:
    beq zero, zero, _ret_0
_regreso___mul:
    beq zero, zero, _ret_3
_regreso___divmod:
    addi t6, zero, 1
    beq ra, t6, _ret_1
    addi t6, zero, 2
    beq ra, t6, _ret_2
    beq zero, zero, _fin
