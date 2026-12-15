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
--  ROM_Programa: el programa compilado (58 instrucciones).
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
           3 => x"04000863",  -- 0x0000000c: beq zero, zero, main
           4 => x"00A02023",  -- 0x00000010: sw a0, 0(zero)
        -- _fin:
           5 => x"00000063",  -- 0x00000014: beq zero, zero, _fin
        -- suma:
           6 => x"FF810113",  -- 0x00000018: addi sp, sp, -8
           7 => x"00112223",  -- 0x0000001c: sw ra, 4(sp)
           8 => x"00812023",  -- 0x00000020: sw s0, 0(sp)
           9 => x"00810413",  -- 0x00000024: addi s0, sp, 8
          10 => x"FE810113",  -- 0x00000028: addi sp, sp, -24
          11 => x"FEA42A23",  -- 0x0000002c: sw a0, -12(s0)
          12 => x"FEB42823",  -- 0x00000030: sw a1, -16(s0)
          13 => x"FF442303",  -- 0x00000034: lw t1, -12(s0)
          14 => x"FF042383",  -- 0x00000038: lw t2, -16(s0)
          15 => x"007302B3",  -- 0x0000003c: add t0, t1, t2
          16 => x"FE542623",  -- 0x00000040: sw t0, -20(s0)
          17 => x"FEC42503",  -- 0x00000044: lw a0, -20(s0)
        -- _fin_suma:
          18 => x"FF840113",  -- 0x00000048: addi sp, s0, -8
          19 => x"00412083",  -- 0x0000004c: lw ra, 4(sp)
          20 => x"00012403",  -- 0x00000050: lw s0, 0(sp)
          21 => x"00810113",  -- 0x00000054: addi sp, sp, 8
          22 => x"08000463",  -- 0x00000058: beq zero, zero, _regreso_suma
        -- main:
          23 => x"FF810113",  -- 0x0000005c: addi sp, sp, -8
          24 => x"00112223",  -- 0x00000060: sw ra, 4(sp)
          25 => x"00812023",  -- 0x00000064: sw s0, 0(sp)
          26 => x"00810413",  -- 0x00000068: addi s0, sp, 8
          27 => x"FD810113",  -- 0x0000006c: addi sp, sp, -40
          28 => x"00500293",  -- 0x00000070: li t0, 5
          29 => x"FE542A23",  -- 0x00000074: sw t0, -12(s0)
          30 => x"00A00293",  -- 0x00000078: li t0, 10
          31 => x"FE542823",  -- 0x0000007c: sw t0, -16(s0)
          32 => x"FF442303",  -- 0x00000080: lw t1, -12(s0)
          33 => x"FF042383",  -- 0x00000084: lw t2, -16(s0)
          34 => x"0063A2B3",  -- 0x00000088: slt t0, t2, t1
          35 => x"0012C293",  -- 0x0000008c: xori t0, t0, 1
          36 => x"FE542623",  -- 0x00000090: sw t0, -20(s0)
          37 => x"FEC42283",  -- 0x00000094: lw t0, -20(s0)
          38 => x"02028863",  -- 0x00000098: beqz t0, _L2
          39 => x"FF442283",  -- 0x0000009c: lw t0, -12(s0)
          40 => x"FE542423",  -- 0x000000a0: sw t0, -24(s0)
          41 => x"FF042283",  -- 0x000000a4: lw t0, -16(s0)
          42 => x"FE542223",  -- 0x000000a8: sw t0, -28(s0)
          43 => x"FE842503",  -- 0x000000ac: lw a0, -24(s0)
          44 => x"FE442583",  -- 0x000000b0: lw a1, -28(s0)
          45 => x"00100093",  -- 0x000000b4: addi ra, zero, 1
          46 => x"F60000E3",  -- 0x000000b8: beq zero, zero, suma
          47 => x"FEA42023",  -- 0x000000bc: sw a0, -32(s0)
          48 => x"FE042283",  -- 0x000000c0: lw t0, -32(s0)
          49 => x"FE542A23",  -- 0x000000c4: sw t0, -12(s0)
        -- _L2:
          50 => x"FF442503",  -- 0x000000c8: lw a0, -12(s0)
        -- _fin_main:
          51 => x"FF840113",  -- 0x000000cc: addi sp, s0, -8
          52 => x"00412083",  -- 0x000000d0: lw ra, 4(sp)
          53 => x"00012403",  -- 0x000000d4: lw s0, 0(sp)
          54 => x"00810113",  -- 0x000000d8: addi sp, sp, 8
          55 => x"00000463",  -- 0x000000dc: beq zero, zero, _regreso_main
        -- _regreso_suma:
          56 => x"FC000EE3",  -- 0x000000e0: beq zero, zero, _ret_1
        -- _regreso_main:
          57 => x"F20006E3",  -- 0x000000e4: beq zero, zero, _ret_0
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
