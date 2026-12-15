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

    # ---------- función factorial ----------
    .globl factorial
factorial:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -40
    # parámetro n <- a0
    sw a0, -12(s0)
    # t1 = n <= 1
    lw t1, -12(s0)
    li t2, 1
    slt t0, t2, t1
    xori t0, t0, 1
    sw t0, -16(s0)
    # ifFalse t1 goto L2
    lw t0, -16(s0)
    beqz t0, _L2
    # return 1
    li a0, 1
    j _fin_factorial
_L2:
    # t2 = n - 1
    lw t1, -12(s0)
    addi t0, t1, -1
    sw t0, -20(s0)
    # t3 = call factorial(t2)
    lw a0, -20(s0)
    addi ra, zero, 1       # llamada número 1
    beq zero, zero, factorial
_ret_1:
    sw a0, -24(s0)
    # t4 = n * t3
    lw t1, -12(s0)
    lw t2, -24(s0)
    addi a0, t1, 0
    addi a1, t2, 0
    addi ra, zero, 2       # llamada número 2
    beq zero, zero, __mul
_ret_2:
    addi t0, a0, 0
    sw t0, -28(s0)
    # return t4
    lw a0, -28(s0)
_fin_factorial:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_factorial

    # ---------- función fib ----------
    .globl fib
fib:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -40
    # parámetro n <- a0
    sw a0, -12(s0)
    # t2 = n < 2
    lw t1, -12(s0)
    slti t0, t1, 2
    sw t0, -20(s0)
    # ifFalse t2 goto L3
    lw t0, -20(s0)
    beqz t0, _L3
    # t1 = n
    lw t0, -12(s0)
    sw t0, -16(s0)
    # goto L4
    j _L4
_L3:
    # t3 = n - 1
    lw t1, -12(s0)
    addi t0, t1, -1
    sw t0, -24(s0)
    # t4 = call fib(t3)
    lw a0, -24(s0)
    addi ra, zero, 3       # llamada número 3
    beq zero, zero, fib
_ret_3:
    sw a0, -28(s0)
    # t5 = n - 2
    lw t1, -12(s0)
    addi t0, t1, -2
    sw t0, -32(s0)
    # t6 = call fib(t5)
    lw a0, -32(s0)
    addi ra, zero, 4       # llamada número 4
    beq zero, zero, fib
_ret_4:
    sw a0, -36(s0)
    # t7 = t4 + t6
    lw t1, -28(s0)
    lw t2, -36(s0)
    add t0, t1, t2
    sw t0, -40(s0)
    # t1 = t7
    lw t0, -40(s0)
    sw t0, -16(s0)
_L4:
    # return t1
    lw a0, -16(s0)
_fin_fib:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_fib

    # ---------- función mcd ----------
    .globl mcd
mcd:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -40
    # parámetro a <- a0
    sw a0, -12(s0)
    # parámetro b <- a1
    sw a1, -16(s0)
_L5:
    # t1 = b != 0
    lw t1, -16(s0)
    li t2, 0
    sub t0, t1, t2
    snez t0, t0
    sw t0, -24(s0)
    # ifFalse t1 goto L6
    lw t0, -24(s0)
    beqz t0, _L6
    # t = b
    lw t0, -16(s0)
    sw t0, -20(s0)
    # t2 = a % b
    lw t1, -12(s0)
    lw t2, -16(s0)
    addi a0, t1, 0
    addi a1, t2, 0
    addi ra, zero, 5       # llamada número 5
    beq zero, zero, __divmod
_ret_5:
    addi t0, a1, 0
    sw t0, -28(s0)
    # b = t2
    lw t0, -28(s0)
    sw t0, -16(s0)
    # a = t
    lw t0, -20(s0)
    sw t0, -12(s0)
    # goto L5
    j _L5
_L6:
    # return a
    lw a0, -12(s0)
_fin_mcd:
    addi sp, s0, -8
    lw ra, 4(sp)
    lw s0, 0(sp)
    addi sp, sp, 8
    beq zero, zero, _regreso_mcd

    # ---------- función main ----------
    .globl main
main:
    addi sp, sp, -8
    sw ra, 4(sp)
    sw s0, 0(sp)
    addi s0, sp, 8
    addi sp, sp, -40
    # t1 = call factorial(5)
    li a0, 5
    addi ra, zero, 6       # llamada número 6
    beq zero, zero, factorial
_ret_6:
    sw a0, -12(s0)
    # t2 = call fib(10)
    li a0, 10
    addi ra, zero, 7       # llamada número 7
    beq zero, zero, fib
_ret_7:
    sw a0, -16(s0)
    # t3 = t1 + t2
    lw t1, -12(s0)
    lw t2, -16(s0)
    add t0, t1, t2
    sw t0, -20(s0)
    # t4 = call mcd(48, 36)
    li a0, 48
    li a1, 36
    addi ra, zero, 8       # llamada número 8
    beq zero, zero, mcd
_ret_8:
    sw a0, -24(s0)
    # t5 = t3 + t4
    lw t1, -20(s0)
    lw t2, -24(s0)
    add t0, t1, t2
    sw t0, -28(s0)
    # return t5
    lw a0, -28(s0)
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
_regreso_factorial:
    addi t6, zero, 1
    beq ra, t6, _ret_1
    addi t6, zero, 6
    beq ra, t6, _ret_6
    beq zero, zero, _fin
_regreso_fib:
    addi t6, zero, 3
    beq ra, t6, _ret_3
    addi t6, zero, 4
    beq ra, t6, _ret_4
    addi t6, zero, 7
    beq ra, t6, _ret_7
    beq zero, zero, _fin
_regreso_mcd:
    beq zero, zero, _ret_8
_regreso_main:
    beq zero, zero, _ret_0
_regreso___mul:
    beq zero, zero, _ret_2
_regreso___divmod:
    beq zero, zero, _ret_5
