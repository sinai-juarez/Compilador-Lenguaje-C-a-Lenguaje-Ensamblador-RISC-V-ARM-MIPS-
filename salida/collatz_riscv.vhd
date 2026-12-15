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
--  ROM_Programa: el programa compilado (161 instrucciones).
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
           3 => x"10000A63",  -- 0x0000000c: beq zero, zero, main
           4 => x"00A02023",  -- 0x00000010: sw a0, 0(zero)
        -- _fin:
           5 => x"00000063",  -- 0x00000014: beq zero, zero, _fin
        -- pasos_collatz:
           6 => x"FF810113",  -- 0x00000018: addi sp, sp, -8
           7 => x"00112223",  -- 0x0000001c: sw ra, 4(sp)
           8 => x"00812023",  -- 0x00000020: sw s0, 0(sp)
           9 => x"00810413",  -- 0x00000024: addi s0, sp, 8
          10 => x"FC810113",  -- 0x00000028: addi sp, sp, -56
          11 => x"FEA42A23",  -- 0x0000002c: sw a0, -12(s0)
          12 => x"00000293",  -- 0x00000030: li t0, 0
          13 => x"FE542823",  -- 0x00000034: sw t0, -16(s0)
        -- _L1:
          14 => x"FF442303",  -- 0x00000038: lw t1, -12(s0)
          15 => x"00100393",  -- 0x0000003c: li t2, 1
          16 => x"407302B3",  -- 0x00000040: sub t0, t1, t2
          17 => x"005032B3",  -- 0x00000044: snez t0, t0
          18 => x"FE542623",  -- 0x00000048: sw t0, -20(s0)
          19 => x"FEC42283",  -- 0x0000004c: lw t0, -20(s0)
          20 => x"0A028C63",  -- 0x00000050: beqz t0, _L2
          21 => x"FF442303",  -- 0x00000054: lw t1, -12(s0)
          22 => x"00200393",  -- 0x00000058: li t2, 2
          23 => x"00030513",  -- 0x0000005c: addi a0, t1, 0
          24 => x"00038593",  -- 0x00000060: addi a1, t2, 0
          25 => x"00100093",  -- 0x00000064: addi ra, zero, 1
          26 => x"18000863",  -- 0x00000068: beq zero, zero, __divmod
          27 => x"00058293",  -- 0x0000006c: addi t0, a1, 0
          28 => x"FE542423",  -- 0x00000070: sw t0, -24(s0)
          29 => x"FE842303",  -- 0x00000074: lw t1, -24(s0)
          30 => x"00000393",  -- 0x00000078: li t2, 0
          31 => x"407302B3",  -- 0x0000007c: sub t0, t1, t2
          32 => x"0012B293",  -- 0x00000080: seqz t0, t0
          33 => x"FE542223",  -- 0x00000084: sw t0, -28(s0)
          34 => x"FE442283",  -- 0x00000088: lw t0, -28(s0)
          35 => x"02028863",  -- 0x0000008c: beqz t0, _L3
          36 => x"FF442303",  -- 0x00000090: lw t1, -12(s0)
          37 => x"00200393",  -- 0x00000094: li t2, 2
          38 => x"00030513",  -- 0x00000098: addi a0, t1, 0
          39 => x"00038593",  -- 0x0000009c: addi a1, t2, 0
          40 => x"00200093",  -- 0x000000a0: addi ra, zero, 2
          41 => x"14000A63",  -- 0x000000a4: beq zero, zero, __divmod
          42 => x"00050293",  -- 0x000000a8: addi t0, a0, 0
          43 => x"FE542023",  -- 0x000000ac: sw t0, -32(s0)
          44 => x"FE042283",  -- 0x000000b0: lw t0, -32(s0)
          45 => x"FE542A23",  -- 0x000000b4: sw t0, -12(s0)
          46 => x"02000C63",  -- 0x000000b8: j _L4
        -- _L3:
          47 => x"00300313",  -- 0x000000bc: li t1, 3
          48 => x"FF442383",  -- 0x000000c0: lw t2, -12(s0)
          49 => x"00030513",  -- 0x000000c4: addi a0, t1, 0
          50 => x"00038593",  -- 0x000000c8: addi a1, t2, 0
          51 => x"00300093",  -- 0x000000cc: addi ra, zero, 3
          52 => x"10000063",  -- 0x000000d0: beq zero, zero, __mul
          53 => x"00050293",  -- 0x000000d4: addi t0, a0, 0
          54 => x"FC542E23",  -- 0x000000d8: sw t0, -36(s0)
          55 => x"FDC42303",  -- 0x000000dc: lw t1, -36(s0)
          56 => x"00130293",  -- 0x000000e0: addi t0, t1, 1
          57 => x"FC542C23",  -- 0x000000e4: sw t0, -40(s0)
          58 => x"FD842283",  -- 0x000000e8: lw t0, -40(s0)
          59 => x"FE542A23",  -- 0x000000ec: sw t0, -12(s0)
        -- _L4:
          60 => x"FF042303",  -- 0x000000f0: lw t1, -16(s0)
          61 => x"00130293",  -- 0x000000f4: addi t0, t1, 1
          62 => x"FC542A23",  -- 0x000000f8: sw t0, -44(s0)
          63 => x"FD442283",  -- 0x000000fc: lw t0, -44(s0)
          64 => x"FE542823",  -- 0x00000100: sw t0, -16(s0)
          65 => x"F2000AE3",  -- 0x00000104: j _L1
          66 => x"FF042503",  -- 0x00000108: lw a0, -16(s0)
          67 => x"FF840113",  -- 0x0000010c: addi sp, s0, -8
          68 => x"00412083",  -- 0x00000110: lw ra, 4(sp)
          69 => x"00012403",  -- 0x00000114: lw s0, 0(sp)
          70 => x"00810113",  -- 0x00000118: addi sp, sp, 8
          71 => x"14000463",  -- 0x0000011c: beq zero, zero, _regreso_pasos_collatz
          72 => x"FF810113",  -- 0x00000120: addi sp, sp, -8
          73 => x"00112223",  -- 0x00000124: sw ra, 4(sp)
          74 => x"00812023",  -- 0x00000128: sw s0, 0(sp)
          75 => x"00810413",  -- 0x0000012c: addi s0, sp, 8
          76 => x"FC810113",  -- 0x00000130: addi sp, sp, -56
          77 => x"01B00293",  -- 0x00000134: li t0, 27
          78 => x"FE542A23",  -- 0x00000138: sw t0, -12(s0)
          79 => x"FF442503",  -- 0x0000013c: lw a0, -12(s0)
          80 => x"00400093",  -- 0x00000140: addi ra, zero, 4
          81 => x"EC000AE3",  -- 0x00000144: beq zero, zero, pasos_collatz
          82 => x"FEA42623",  -- 0x00000148: sw a0, -20(s0)
          83 => x"FEC42283",  -- 0x0000014c: lw t0, -20(s0)
          84 => x"FE542823",  -- 0x00000150: sw t0, -16(s0)
          85 => x"10000293",  -- 0x00000154: la t0, __salida
          86 => x"FE542423",  -- 0x00000158: sw t0, -24(s0)
          87 => x"50000F93",  -- 0x0000015c: la t6, __n_salida
          88 => x"000FA283",  -- 0x00000160: lw t0, 0(t6)
          89 => x"FE542223",  -- 0x00000164: sw t0, -28(s0)
          90 => x"50000F93",  -- 0x00000168: la t6, __n_salida
          91 => x"000FA303",  -- 0x0000016c: lw t1, 0(t6)
          92 => x"00130293",  -- 0x00000170: addi t0, t1, 1
          93 => x"FE542023",  -- 0x00000174: sw t0, -32(s0)
          94 => x"FE042283",  -- 0x00000178: lw t0, -32(s0)
          95 => x"50000F93",  -- 0x0000017c: la t6, __n_salida
          96 => x"005FA023",  -- 0x00000180: sw t0, 0(t6)
          97 => x"FE442303",  -- 0x00000184: lw t1, -28(s0)
          98 => x"0FF37293",  -- 0x00000188: andi t0, t1, 255
          99 => x"FC542E23",  -- 0x0000018c: sw t0, -36(s0)
         100 => x"FDC42303",  -- 0x00000190: lw t1, -36(s0)
         101 => x"00231293",  -- 0x00000194: slli t0, t1, 2
         102 => x"FC542C23",  -- 0x00000198: sw t0, -40(s0)
         103 => x"FE842303",  -- 0x0000019c: lw t1, -24(s0)
         104 => x"FD842383",  -- 0x000001a0: lw t2, -40(s0)
         105 => x"007302B3",  -- 0x000001a4: add t0, t1, t2
         106 => x"FC542A23",  -- 0x000001a8: sw t0, -44(s0)
         107 => x"FD442303",  -- 0x000001ac: lw t1, -44(s0)
         108 => x"FF042383",  -- 0x000001b0: lw t2, -16(s0)
         109 => x"00732023",  -- 0x000001b4: sw t2, 0(t1)
         110 => x"FF042503",  -- 0x000001b8: lw a0, -16(s0)
         111 => x"FF840113",  -- 0x000001bc: addi sp, s0, -8
         112 => x"00412083",  -- 0x000001c0: lw ra, 4(sp)
         113 => x"00012403",  -- 0x000001c4: lw s0, 0(sp)
         114 => x"00810113",  -- 0x000001c8: addi sp, sp, 8
         115 => x"08000E63",  -- 0x000001cc: beq zero, zero, _regreso_main
         116 => x"00000293",  -- 0x000001d0: addi t0, zero, 0
         117 => x"00058E63",  -- 0x000001d4: beq a1, zero, _mul_fin
         118 => x"0015FF13",  -- 0x000001d8: andi t5, a1, 1
         119 => x"000F0463",  -- 0x000001dc: beq t5, zero, _mul_sig
         120 => x"00A282B3",  -- 0x000001e0: add t0, t0, a0
         121 => x"00151513",  -- 0x000001e4: slli a0, a0, 1
         122 => x"0015D593",  -- 0x000001e8: srli a1, a1, 1
         123 => x"FE0004E3",  -- 0x000001ec: beq zero, zero, _mul_ciclo
         124 => x"00028513",  -- 0x000001f0: addi a0, t0, 0
         125 => x"06000C63",  -- 0x000001f4: beq zero, zero, _regreso___mul
         126 => x"00052633",  -- 0x000001f8: slt a2, a0, zero
         127 => x"0005A6B3",  -- 0x000001fc: slt a3, a1, zero
         128 => x"00060463",  -- 0x00000200: beq a2, zero, _dm_a
         129 => x"40A00533",  -- 0x00000204: sub a0, zero, a0
         130 => x"00068463",  -- 0x00000208: beq a3, zero, _dm_b
         131 => x"40B005B3",  -- 0x0000020c: sub a1, zero, a1
         132 => x"00000293",  -- 0x00000210: addi t0, zero, 0
         133 => x"00000313",  -- 0x00000214: addi t1, zero, 0
         134 => x"02000393",  -- 0x00000218: addi t2, zero, 32
         135 => x"00131313",  -- 0x0000021c: slli t1, t1, 1
         136 => x"01F55F13",  -- 0x00000220: srli t5, a0, 31
         137 => x"01E36333",  -- 0x00000224: or t1, t1, t5
         138 => x"00151513",  -- 0x00000228: slli a0, a0, 1
         139 => x"00129293",  -- 0x0000022c: slli t0, t0, 1
         140 => x"00B36663",  -- 0x00000230: bltu t1, a1, _dm_sig
         141 => x"40B30333",  -- 0x00000234: sub t1, t1, a1
         142 => x"0012E293",  -- 0x00000238: ori t0, t0, 1
         143 => x"FFF38393",  -- 0x0000023c: addi t2, t2, -1
         144 => x"FC039EE3",  -- 0x00000240: bne t2, zero, _dm_ciclo
         145 => x"00C6C6B3",  -- 0x00000244: xor a3, a3, a2
         146 => x"00068463",  -- 0x00000248: beq a3, zero, _dm_c
         147 => x"405002B3",  -- 0x0000024c: sub t0, zero, t0
         148 => x"00060463",  -- 0x00000250: beq a2, zero, _dm_r
         149 => x"40600333",  -- 0x00000254: sub t1, zero, t1
         150 => x"00028513",  -- 0x00000258: addi a0, t0, 0
         151 => x"00030593",  -- 0x0000025c: addi a1, t1, 0
         152 => x"00000863",  -- 0x00000260: beq zero, zero, _regreso___divmod
         153 => x"EE0002E3",  -- 0x00000264: beq zero, zero, _ret_4
         154 => x"DA0004E3",  -- 0x00000268: beq zero, zero, _ret_0
         155 => x"E60004E3",  -- 0x0000026c: beq zero, zero, _ret_3
         156 => x"00100F93",  -- 0x00000270: addi t6, zero, 1
         157 => x"DFF08CE3",  -- 0x00000274: beq ra, t6, _ret_1
         158 => x"00200F93",  -- 0x00000278: addi t6, zero, 2
         159 => x"E3F086E3",  -- 0x0000027c: beq ra, t6, _ret_2
         160 => x"D8000AE3",  -- 0x00000280: beq zero, zero, _fin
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
--    0x00000100         variables globales (1028 bytes)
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
          64 => x"00000000",  -- __salida
          66 => x"00000000",  -- _L2
          67 => x"00000000",  -- _fin_pasos_collatz
          72 => x"00000000",  -- main
          82 => x"00000000",  -- _ret_4
         111 => x"00000000",  -- _fin_main
         116 => x"00000000",  -- __mul
         117 => x"00000000",  -- _mul_ciclo
         121 => x"00000000",  -- _mul_sig
         124 => x"00000000",  -- _mul_fin
         126 => x"00000000",  -- __divmod
         130 => x"00000000",  -- _dm_a
         132 => x"00000000",  -- _dm_b
         135 => x"00000000",  -- _dm_ciclo
         143 => x"00000000",  -- _dm_sig
         148 => x"00000000",  -- _dm_c
         150 => x"00000000",  -- _dm_r
         153 => x"00000000",  -- _regreso_pasos_collatz
         154 => x"00000000",  -- _regreso_main
         155 => x"00000000",  -- _regreso___mul
         156 => x"00000000",  -- _regreso___divmod
         320 => x"00000000",  -- __n_salida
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
