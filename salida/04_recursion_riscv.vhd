-- ############################################################
--  Programa compilado para el procesador del repositorio
--  "RISC-V con Pipelining" (RV32I segmentado, 40 archivos en src/).
--  Generado por el compilador C -> RISC-V -> VHDL.
--
--  Sus archivos NO se modifican: este archivo agrega una ROM y una RAM
--  con el programa y una configuration que las conecta a su Procesador,
--  igual que tb_Fibonacci. Compila en VHDL-93 / -2006.
--
--  Active-HDL:
--    1) Agrega este archivo al diseno RISCV_Pipeline (junto a los de src/).
--    2) Compila este archivo DESPUES de compile.do:   acom -2006 <archivo>.vhd
--    3) asim cfg_Programa_Compilado
--    4) run -all     (se detiene solo; el resultado sale en la consola)
--
--  GHDL (en la carpeta src/, despues de analizar todos sus archivos):
--    ghdl -a <archivo>.vhd
--    ghdl -e cfg_Programa_Compilado
--    ghdl -r cfg_Programa_Compilado
-- ############################################################

-- ==================== Programa_Compilado_pkg.vhd ====================
-- ============================================================
--  Programa_Compilado_pkg: avisos de la RAM al testbench
-- ============================================================
library ieee;
use ieee.std_logic_1164.all;

package Programa_Compilado_pkg is
    signal programa_terminado : std_logic := '0';
    signal resultado_main     : std_logic_vector(31 downto 0) := (others => '0');
end package Programa_Compilado_pkg;

-- ==================== ROM_Programa.vhd ====================
-- ============================================================
--  ROM_Programa: el programa compilado (202 instrucciones).
--  Mismos puertos que MemoriaInstrucciones; 1024 palabras en lugar de 64,
--  por eso el indice usa direccion(11 downto 2).
-- ============================================================
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;

entity ROM_Programa is
    port (
        direccion   : in  std_logic_vector(31 downto 0);  -- PC
        instruccion : out std_logic_vector(31 downto 0)
    );
end entity ROM_Programa;

architecture Behavioral of ROM_Programa is
    type ROM_ARRAY is array (0 to 1023) of std_logic_vector(31 downto 0);
    constant NOP : std_logic_vector(31 downto 0) := x"00000013"; -- addi x0,x0,0
    constant rom : ROM_ARRAY := (
        -- _start:
           0 => x"00800113",  -- 0x00000000: li sp, 16384
           1 => x"00B11113",  -- 0x00000004: li sp, 16384  (cont.)
           2 => x"00000093",  -- 0x00000008: addi ra, zero, 0
           3 => x"1C000463",  -- 0x0000000c: beq zero, zero, main
           4 => x"00A02023",  -- 0x00000010: sw a0, 0(zero)
        -- _fin:
           5 => x"00000063",  -- 0x00000014: beq zero, zero, _fin
        -- factorial:
           6 => x"FF810113",  -- 0x00000018: addi sp, sp, -8
           7 => x"00112223",  -- 0x0000001c: sw ra, 4(sp)
           8 => x"00812023",  -- 0x00000020: sw s0, 0(sp)
           9 => x"00810413",  -- 0x00000024: addi s0, sp, 8
          10 => x"FD810113",  -- 0x00000028: addi sp, sp, -40
          11 => x"FEA42A23",  -- 0x0000002c: sw a0, -12(s0)
          12 => x"FF442303",  -- 0x00000030: lw t1, -12(s0)
          13 => x"00100393",  -- 0x00000034: li t2, 1
          14 => x"0063A2B3",  -- 0x00000038: slt t0, t2, t1
          15 => x"0012C293",  -- 0x0000003c: xori t0, t0, 1
          16 => x"FE542823",  -- 0x00000040: sw t0, -16(s0)
          17 => x"FF042283",  -- 0x00000044: lw t0, -16(s0)
          18 => x"00028663",  -- 0x00000048: beqz t0, _L2
          19 => x"00100513",  -- 0x0000004c: li a0, 1
          20 => x"04000263",  -- 0x00000050: j _fin_factorial
        -- _L2:
          21 => x"FF442303",  -- 0x00000054: lw t1, -12(s0)
          22 => x"FFF30293",  -- 0x00000058: addi t0, t1, -1
          23 => x"FE542623",  -- 0x0000005c: sw t0, -20(s0)
          24 => x"FEC42503",  -- 0x00000060: lw a0, -20(s0)
          25 => x"00100093",  -- 0x00000064: addi ra, zero, 1
          26 => x"FA0008E3",  -- 0x00000068: beq zero, zero, factorial
          27 => x"FEA42423",  -- 0x0000006c: sw a0, -24(s0)
          28 => x"FF442303",  -- 0x00000070: lw t1, -12(s0)
          29 => x"FE842383",  -- 0x00000074: lw t2, -24(s0)
          30 => x"00030513",  -- 0x00000078: addi a0, t1, 0
          31 => x"00038593",  -- 0x0000007c: addi a1, t2, 0
          32 => x"00200093",  -- 0x00000080: addi ra, zero, 2
          33 => x"1C000863",  -- 0x00000084: beq zero, zero, __mul
          34 => x"00050293",  -- 0x00000088: addi t0, a0, 0
          35 => x"FE542223",  -- 0x0000008c: sw t0, -28(s0)
          36 => x"FE442503",  -- 0x00000090: lw a0, -28(s0)
        -- _fin_factorial:
          37 => x"FF840113",  -- 0x00000094: addi sp, s0, -8
          38 => x"00412083",  -- 0x00000098: lw ra, 4(sp)
          39 => x"00012403",  -- 0x0000009c: lw s0, 0(sp)
          40 => x"00810113",  -- 0x000000a0: addi sp, sp, 8
          41 => x"24000263",  -- 0x000000a4: beq zero, zero, _regreso_factorial
        -- fib:
          42 => x"FF810113",  -- 0x000000a8: addi sp, sp, -8
          43 => x"00112223",  -- 0x000000ac: sw ra, 4(sp)
          44 => x"00812023",  -- 0x000000b0: sw s0, 0(sp)
          45 => x"00810413",  -- 0x000000b4: addi s0, sp, 8
          46 => x"FD810113",  -- 0x000000b8: addi sp, sp, -40
          47 => x"FEA42A23",  -- 0x000000bc: sw a0, -12(s0)
          48 => x"FF442303",  -- 0x000000c0: lw t1, -12(s0)
          49 => x"00232293",  -- 0x000000c4: slti t0, t1, 2
          50 => x"FE542623",  -- 0x000000c8: sw t0, -20(s0)
          51 => x"FEC42283",  -- 0x000000cc: lw t0, -20(s0)
          52 => x"00028863",  -- 0x000000d0: beqz t0, _L3
          53 => x"FF442283",  -- 0x000000d4: lw t0, -12(s0)
          54 => x"FE542823",  -- 0x000000d8: sw t0, -16(s0)
          55 => x"04000A63",  -- 0x000000dc: j _L4
        -- _L3:
          56 => x"FF442303",  -- 0x000000e0: lw t1, -12(s0)
          57 => x"FFF30293",  -- 0x000000e4: addi t0, t1, -1
          58 => x"FE542423",  -- 0x000000e8: sw t0, -24(s0)
          59 => x"FE842503",  -- 0x000000ec: lw a0, -24(s0)
          60 => x"00300093",  -- 0x000000f0: addi ra, zero, 3
          61 => x"FA000AE3",  -- 0x000000f4: beq zero, zero, fib
          62 => x"FEA42223",  -- 0x000000f8: sw a0, -28(s0)
          63 => x"FF442303",  -- 0x000000fc: lw t1, -12(s0)
          64 => x"FFE30293",  -- 0x00000100: addi t0, t1, -2
          65 => x"FE542023",  -- 0x00000104: sw t0, -32(s0)
          66 => x"FE042503",  -- 0x00000108: lw a0, -32(s0)
          67 => x"00400093",  -- 0x0000010c: addi ra, zero, 4
          68 => x"F8000CE3",  -- 0x00000110: beq zero, zero, fib
          69 => x"FCA42E23",  -- 0x00000114: sw a0, -36(s0)
          70 => x"FE442303",  -- 0x00000118: lw t1, -28(s0)
          71 => x"FDC42383",  -- 0x0000011c: lw t2, -36(s0)
          72 => x"007302B3",  -- 0x00000120: add t0, t1, t2
          73 => x"FC542C23",  -- 0x00000124: sw t0, -40(s0)
          74 => x"FD842283",  -- 0x00000128: lw t0, -40(s0)
          75 => x"FE542823",  -- 0x0000012c: sw t0, -16(s0)
        -- _L4:
          76 => x"FF042503",  -- 0x00000130: lw a0, -16(s0)
        -- _fin_fib:
          77 => x"FF840113",  -- 0x00000134: addi sp, s0, -8
          78 => x"00412083",  -- 0x00000138: lw ra, 4(sp)
          79 => x"00012403",  -- 0x0000013c: lw s0, 0(sp)
          80 => x"00810113",  -- 0x00000140: addi sp, sp, 8
          81 => x"1A000C63",  -- 0x00000144: beq zero, zero, _regreso_fib
        -- mcd:
          82 => x"FF810113",  -- 0x00000148: addi sp, sp, -8
          83 => x"00112223",  -- 0x0000014c: sw ra, 4(sp)
          84 => x"00812023",  -- 0x00000150: sw s0, 0(sp)
          85 => x"00810413",  -- 0x00000154: addi s0, sp, 8
          86 => x"FD810113",  -- 0x00000158: addi sp, sp, -40
          87 => x"FEA42A23",  -- 0x0000015c: sw a0, -12(s0)
          88 => x"FEB42823",  -- 0x00000160: sw a1, -16(s0)
        -- _L5:
          89 => x"FF042303",  -- 0x00000164: lw t1, -16(s0)
          90 => x"00000393",  -- 0x00000168: li t2, 0
          91 => x"407302B3",  -- 0x0000016c: sub t0, t1, t2
          92 => x"005032B3",  -- 0x00000170: snez t0, t0
          93 => x"FE542423",  -- 0x00000174: sw t0, -24(s0)
          94 => x"FE842283",  -- 0x00000178: lw t0, -24(s0)
          95 => x"04028063",  -- 0x0000017c: beqz t0, _L6
          96 => x"FF042283",  -- 0x00000180: lw t0, -16(s0)
          97 => x"FE542623",  -- 0x00000184: sw t0, -20(s0)
          98 => x"FF442303",  -- 0x00000188: lw t1, -12(s0)
          99 => x"FF042383",  -- 0x0000018c: lw t2, -16(s0)
         100 => x"00030513",  -- 0x00000190: addi a0, t1, 0
         101 => x"00038593",  -- 0x00000194: addi a1, t2, 0
         102 => x"00500093",  -- 0x00000198: addi ra, zero, 5
         103 => x"0E000063",  -- 0x0000019c: beq zero, zero, __divmod
         104 => x"00058293",  -- 0x000001a0: addi t0, a1, 0
         105 => x"FE542223",  -- 0x000001a4: sw t0, -28(s0)
         106 => x"FE442283",  -- 0x000001a8: lw t0, -28(s0)
         107 => x"FE542823",  -- 0x000001ac: sw t0, -16(s0)
         108 => x"FEC42283",  -- 0x000001b0: lw t0, -20(s0)
         109 => x"FE542A23",  -- 0x000001b4: sw t0, -12(s0)
         110 => x"FA0006E3",  -- 0x000001b8: j _L5
        -- _L6:
         111 => x"FF442503",  -- 0x000001bc: lw a0, -12(s0)
        -- _fin_mcd:
         112 => x"FF840113",  -- 0x000001c0: addi sp, s0, -8
         113 => x"00412083",  -- 0x000001c4: lw ra, 4(sp)
         114 => x"00012403",  -- 0x000001c8: lw s0, 0(sp)
         115 => x"00810113",  -- 0x000001cc: addi sp, sp, 8
         116 => x"14000463",  -- 0x000001d0: beq zero, zero, _regreso_mcd
        -- main:
         117 => x"FF810113",  -- 0x000001d4: addi sp, sp, -8
         118 => x"00112223",  -- 0x000001d8: sw ra, 4(sp)
         119 => x"00812023",  -- 0x000001dc: sw s0, 0(sp)
         120 => x"00810413",  -- 0x000001e0: addi s0, sp, 8
         121 => x"FD810113",  -- 0x000001e4: addi sp, sp, -40
         122 => x"00500513",  -- 0x000001e8: li a0, 5
         123 => x"00600093",  -- 0x000001ec: addi ra, zero, 6
         124 => x"E20004E3",  -- 0x000001f0: beq zero, zero, factorial
         125 => x"FEA42A23",  -- 0x000001f4: sw a0, -12(s0)
         126 => x"00A00513",  -- 0x000001f8: li a0, 10
         127 => x"00700093",  -- 0x000001fc: addi ra, zero, 7
         128 => x"EA0004E3",  -- 0x00000200: beq zero, zero, fib
         129 => x"FEA42823",  -- 0x00000204: sw a0, -16(s0)
         130 => x"FF442303",  -- 0x00000208: lw t1, -12(s0)
         131 => x"FF042383",  -- 0x0000020c: lw t2, -16(s0)
         132 => x"007302B3",  -- 0x00000210: add t0, t1, t2
         133 => x"FE542623",  -- 0x00000214: sw t0, -20(s0)
         134 => x"03000513",  -- 0x00000218: li a0, 48
         135 => x"02400593",  -- 0x0000021c: li a1, 36
         136 => x"00800093",  -- 0x00000220: addi ra, zero, 8
         137 => x"F20002E3",  -- 0x00000224: beq zero, zero, mcd
         138 => x"FEA42423",  -- 0x00000228: sw a0, -24(s0)
         139 => x"FEC42303",  -- 0x0000022c: lw t1, -20(s0)
         140 => x"FE842383",  -- 0x00000230: lw t2, -24(s0)
         141 => x"007302B3",  -- 0x00000234: add t0, t1, t2
         142 => x"FE542223",  -- 0x00000238: sw t0, -28(s0)
         143 => x"FE442503",  -- 0x0000023c: lw a0, -28(s0)
        -- _fin_main:
         144 => x"FF840113",  -- 0x00000240: addi sp, s0, -8
         145 => x"00412083",  -- 0x00000244: lw ra, 4(sp)
         146 => x"00012403",  -- 0x00000248: lw s0, 0(sp)
         147 => x"00810113",  -- 0x0000024c: addi sp, sp, 8
         148 => x"0C000663",  -- 0x00000250: beq zero, zero, _regreso_main
        -- __mul:
         149 => x"00000293",  -- 0x00000254: addi t0, zero, 0
        -- _mul_ciclo:
         150 => x"00058E63",  -- 0x00000258: beq a1, zero, _mul_fin
         151 => x"0015FF13",  -- 0x0000025c: andi t5, a1, 1
         152 => x"000F0463",  -- 0x00000260: beq t5, zero, _mul_sig
         153 => x"00A282B3",  -- 0x00000264: add t0, t0, a0
        -- _mul_sig:
         154 => x"00151513",  -- 0x00000268: slli a0, a0, 1
         155 => x"0015D593",  -- 0x0000026c: srli a1, a1, 1
         156 => x"FE0004E3",  -- 0x00000270: beq zero, zero, _mul_ciclo
        -- _mul_fin:
         157 => x"00028513",  -- 0x00000274: addi a0, t0, 0
         158 => x"0A000463",  -- 0x00000278: beq zero, zero, _regreso___mul
        -- __divmod:
         159 => x"00052633",  -- 0x0000027c: slt a2, a0, zero
         160 => x"0005A6B3",  -- 0x00000280: slt a3, a1, zero
         161 => x"00060463",  -- 0x00000284: beq a2, zero, _dm_a
         162 => x"40A00533",  -- 0x00000288: sub a0, zero, a0
        -- _dm_a:
         163 => x"00068463",  -- 0x0000028c: beq a3, zero, _dm_b
         164 => x"40B005B3",  -- 0x00000290: sub a1, zero, a1
        -- _dm_b:
         165 => x"00000293",  -- 0x00000294: addi t0, zero, 0
         166 => x"00000313",  -- 0x00000298: addi t1, zero, 0
         167 => x"02000393",  -- 0x0000029c: addi t2, zero, 32
        -- _dm_ciclo:
         168 => x"00131313",  -- 0x000002a0: slli t1, t1, 1
         169 => x"01F55F13",  -- 0x000002a4: srli t5, a0, 31
         170 => x"01E36333",  -- 0x000002a8: or t1, t1, t5
         171 => x"00151513",  -- 0x000002ac: slli a0, a0, 1
         172 => x"00129293",  -- 0x000002b0: slli t0, t0, 1
         173 => x"00B36663",  -- 0x000002b4: bltu t1, a1, _dm_sig
         174 => x"40B30333",  -- 0x000002b8: sub t1, t1, a1
         175 => x"0012E293",  -- 0x000002bc: ori t0, t0, 1
        -- _dm_sig:
         176 => x"FFF38393",  -- 0x000002c0: addi t2, t2, -1
         177 => x"FC039EE3",  -- 0x000002c4: bne t2, zero, _dm_ciclo
         178 => x"00C6C6B3",  -- 0x000002c8: xor a3, a3, a2
         179 => x"00068463",  -- 0x000002cc: beq a3, zero, _dm_c
         180 => x"405002B3",  -- 0x000002d0: sub t0, zero, t0
        -- _dm_c:
         181 => x"00060463",  -- 0x000002d4: beq a2, zero, _dm_r
         182 => x"40600333",  -- 0x000002d8: sub t1, zero, t1
        -- _dm_r:
         183 => x"00028513",  -- 0x000002dc: addi a0, t0, 0
         184 => x"00030593",  -- 0x000002e0: addi a1, t1, 0
         185 => x"04000063",  -- 0x000002e4: beq zero, zero, _regreso___divmod
        -- _regreso_factorial:
         186 => x"00100F93",  -- 0x000002e8: addi t6, zero, 1
         187 => x"D9F080E3",  -- 0x000002ec: beq ra, t6, _ret_1
         188 => x"00600F93",  -- 0x000002f0: addi t6, zero, 6
         189 => x"F1F080E3",  -- 0x000002f4: beq ra, t6, _ret_6
         190 => x"D0000EE3",  -- 0x000002f8: beq zero, zero, _fin
        -- _regreso_fib:
         191 => x"00300F93",  -- 0x000002fc: addi t6, zero, 3
         192 => x"DFF08CE3",  -- 0x00000300: beq ra, t6, _ret_3
         193 => x"00400F93",  -- 0x00000304: addi t6, zero, 4
         194 => x"E1F086E3",  -- 0x00000308: beq ra, t6, _ret_4
         195 => x"00700F93",  -- 0x0000030c: addi t6, zero, 7
         196 => x"EFF08AE3",  -- 0x00000310: beq ra, t6, _ret_7
         197 => x"D00000E3",  -- 0x00000314: beq zero, zero, _fin
        -- _regreso_mcd:
         198 => x"F00008E3",  -- 0x00000318: beq zero, zero, _ret_8
        -- _regreso_main:
         199 => x"CE000AE3",  -- 0x0000031c: beq zero, zero, _ret_0
        -- _regreso___mul:
         200 => x"D60004E3",  -- 0x00000320: beq zero, zero, _ret_2
        -- _regreso___divmod:
         201 => x"E6000EE3",  -- 0x00000324: beq zero, zero, _ret_5
        others => NOP
    );
begin
    instruccion <= rom(to_integer(unsigned(direccion(11 downto 2))));
end architecture Behavioral;

-- ==================== RAM_Programa.vhd ====================
-- ============================================================
--  RAM_Programa: memoria de datos con las variables globales.
--  Mismos puertos que MemoriaDeDatos; 4096 palabras (16 KB) en lugar de 256,
--  por eso el indice usa a(13 downto 2).
--    palabra 0          resultado de main (lo escribe el programa al terminar)
--    0x00000100         variables globales (0 bytes)
--    0x00004000 hacia abajo  pila
-- ============================================================
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use work.Programa_Compilado_pkg.all;

entity RAM_Programa is
    port (
        a   : in  std_logic_vector(31 downto 0);   -- resultado de la ALU
        clk : in  std_logic;
        di  : in  std_logic_vector(31 downto 0);   -- dato a escribir (sw)
        wem : in  std_logic;
        do  : out std_logic_vector(31 downto 0)    -- dato leido (lw)
    );
end entity RAM_Programa;

architecture Behavioral of RAM_Programa is
    type RAM_ARRAY is array (0 to 4095) of std_logic_vector(31 downto 0);
    signal ram : RAM_ARRAY := (

        others => (others => '0')
    );
begin
    process(clk)
    begin
        if rising_edge(clk) then
            if wem = '1' then
                ram(to_integer(unsigned(a(13 downto 2)))) <= di;
                if unsigned(a) = 0 then                    -- el programa termino
                    resultado_main <= di;
                    programa_terminado <= '1';
                end if;
            end if;
        end if;
    end process;
    do <= ram(to_integer(unsigned(a(13 downto 2))));
end architecture Behavioral;

-- ==================== tb_Programa_Compilado.vhd ====================
-- ============================================================
--  tb_Programa_Compilado: genera el reloj del Procesador (no tiene reset:
--  todo arranca en 0) y lo detiene cuando main termino. El resultado de main
--  tambien queda en x10 (a0) y en la palabra 0 de la RAM.
-- ============================================================
library ieee;
use ieee.std_logic_1164.all;
use ieee.numeric_std.all;
use work.Programa_Compilado_pkg.all;

entity tb_Programa_Compilado is
end entity tb_Programa_Compilado;

architecture tb of tb_Programa_Compilado is
    component Procesador is
        port (clk : in std_logic);
    end component;
    signal clk : std_logic := '0';
begin
    DUT : Procesador port map (clk => clk);

    reloj : process
        variable ciclos : natural := 0;
    begin
        while programa_terminado = '0' and ciclos < 5000000 loop
            clk <= '0'; wait for 5 ns;
            clk <= '1'; wait for 5 ns;
            ciclos := ciclos + 1;
        end loop;
        if programa_terminado = '1' then
            report "Programa terminado. Resultado de main (a0) = " &
                   integer'image(to_integer(signed(resultado_main))) &
                   "   Ciclos = " & integer'image(ciclos);
        else
            report "El programa no termino en 5000000 ciclos" severity error;
        end if;
        wait;
    end process;
end architecture tb;

-- ============================================================
--  cfg_Programa_Compilado: el Procesador del repositorio SIN cambios,
--  con ROM_Programa y RAM_Programa en lugar de MemoriaInstrucciones y
--  MemoriaDeDatos (igual que tb_Fibonacci hace con ROM_Fibonacci).
-- ============================================================
configuration cfg_Programa_Compilado of tb_Programa_Compilado is
    for tb
        for DUT : Procesador
            use entity work.Procesador(Structural);
            for Structural
                for rom_instrucciones : MemoriaInstrucciones
                    use entity work.ROM_Programa(Behavioral);
                end for;
                for ram_datos : MemoriaDeDatos
                    use entity work.RAM_Programa(Behavioral);
                end for;
            end for;
        end for;
    end for;
end configuration cfg_Programa_Compilado;
