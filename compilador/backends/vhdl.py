"""
FASE 6: ensamblador -> código máquina -> VHDL para el procesador del repositorio
"RISC-V con Pipelining" (github.com/adrianarias2005-toexee/RISC-V-con-Pipelining).

El VHDL se genera SIEMPRE para ese procesador. Si el destino es ARM o MIPS, compilar()
vuelve a generar el programa en RISC-V para su ROM.

No se modifica ningún archivo de ese proyecto. Se usa el mismo mecanismo que su
tb_Fibonacci: una `configuration` que liga las instancias de la ROM y la RAM de
su Procesador.vhd (rom_instrucciones y ram_datos) a otras entidades con los
mismos puertos.  El archivo generado tiene:

  1. Programa_Compilado_pkg  señales para avisar al testbench que terminó
  2. ROM_Programa            ROM de 1024 palabras con el programa compilado
                             (mismos puertos que MemoriaInstrucciones)
  3. RAM_Programa            RAM de 4096 palabras con los datos globales
                             (mismos puertos que MemoriaDeDatos). Cuando el
                             programa escribe la palabra 0 (resultado de main),
                             avisa y lo muestra en la consola.
  4. tb_Programa_Compilado   reloj; se detiene cuando el programa termina
  5. cfg_Programa_Compilado  la configuration que se simula

Todo en ASCII y en VHDL-93 (Active-HDL 8.1 con -2006, ModelSim, GHDL).
listado() da el código máquina de cualquiera de los tres destinos.
"""
import unicodedata

from compilador.ensambladores.rv32i import PALABRAS_RAM, PALABRAS_ROM, TOPE_PILA, ensamblar
from compilador.errores import ErrorCompilacion


def ensamblador_de(destino):
    if destino == "riscv":
        return ensamblar
    if destino == "mips":
        from compilador.ensambladores.mips import ensamblar as ens
        return ens
    if destino == "arm":
        from compilador.ensambladores.arm import ensamblar as ens
        return ens
    raise ErrorCompilacion("VHDL", f"no hay ensamblador para '{destino}'")


def hexa(v):
    return f'x"{v & 0xFFFFFFFF:08X}"'


# Símbolos que no se pueden quitar solo con el acento.
_ASCII = {"→": "->", "←": "<-", "≠": "/=", "≤": "<=", "≥": ">=", "·": "-", "×": "x",
          "–": "-", "—": "-", "“": '"', "”": '"', "‘": "'", "’": "'", "…": "...", "¿": "", "¡": ""}


def a_ascii(texto: str) -> str:
    """Deja el texto en ASCII puro: "operación" -> "operacion", "1ª" -> "1a", "→" -> "->".
    VHDL-93 no acepta UTF-8 ni en los comentarios, y Active-HDL, ModelSim o Quartus muestran basura o
    fallan con caracteres fuera de ASCII. Solo hay acentos en comentarios y mensajes de `report`."""
    for k, v in _ASCII.items():
        texto = texto.replace(k, v)
    texto = unicodedata.normalize("NFKD", texto)
    return "".join(c for c in texto if ord(c) < 128 or not unicodedata.combining(c)).encode("ascii", "replace").decode("ascii")


MAX_CICLOS = 5_000_000


def _rom(imagen) -> str:
    fuente = {}
    for l in imagen.listado:
        for k in range(len(l.palabras)):
            fuente[l.direccion // 4 + k] = l.fuente + ("" if k == 0 else "  (cont.)")
    etiquetas = {}
    datos = _nombres_datos(imagen)
    for nombre, d in imagen.simbolos.items():
        if d < 4 * len(imagen.texto) and nombre not in datos and not nombre.startswith("_ret_"):
            etiquetas.setdefault(d // 4, []).append(nombre)
    filas = []
    for k, p in enumerate(imagen.texto):
        for e in etiquetas.get(k, []):
            filas.append(f"        -- {e}:")
        filas.append(f"        {k:4d} => {hexa(p)},  -- 0x{4 * k:08x}: {fuente.get(k, '')}")
    return f"""-- ============================================================
--  ROM_Programa: el programa compilado ({len(imagen.texto)} instrucciones).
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
    type ROM_ARRAY is array (0 to {PALABRAS_ROM - 1}) of std_logic_vector(31 downto 0);
    constant NOP : std_logic_vector(31 downto 0) := x"00000013"; -- addi x0,x0,0
    constant rom : ROM_ARRAY := (
{chr(10).join(filas)}
        others => NOP
    );
begin
    instruccion <= rom(to_integer(unsigned(direccion(11 downto 2))));
end architecture Behavioral;
"""


def _nombres_datos(imagen):
    return {n for n, d in imagen.simbolos.items() if imagen.base_datos <= d < imagen.base_datos + len(imagen.datos)}


def _ram(imagen) -> str:
    datos = bytes(imagen.datos) + bytes((-len(imagen.datos)) % 4)
    inicio = imagen.base_datos // 4
    nombres = {}
    for n, d in imagen.simbolos.items():
        if imagen.base_datos <= d < imagen.base_datos + len(datos):
            nombres.setdefault((d - imagen.base_datos) // 4, []).append(n)
    filas = []
    for k in range(len(datos) // 4):
        v = int.from_bytes(datos[4 * k:4 * k + 4], "little")
        nota = f"  -- {', '.join(nombres[k])}" if k in nombres else ""
        if v or nota:
            filas.append(f"        {inicio + k:4d} => {hexa(v)},{nota}")
    return f"""-- ============================================================
--  RAM_Programa: memoria de datos con las variables globales.
--  Mismos puertos que MemoriaDeDatos; 4096 palabras (16 KB) en lugar de 256,
--  por eso el indice usa a(13 downto 2).
--    palabra 0          resultado de main (lo escribe el programa al terminar)
--    0x{imagen.base_datos:08x}         variables globales ({len(imagen.datos)} bytes)
--    0x{TOPE_PILA:08x} hacia abajo  pila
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
    type RAM_ARRAY is array (0 to {PALABRAS_RAM - 1}) of std_logic_vector(31 downto 0);
    signal ram : RAM_ARRAY := (
{chr(10).join(filas)}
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
"""


PAQUETE = """-- ============================================================
--  Programa_Compilado_pkg: avisos de la RAM al testbench
-- ============================================================
library ieee;
use ieee.std_logic_1164.all;

package Programa_Compilado_pkg is
    signal programa_terminado : std_logic := '0';
    signal resultado_main     : std_logic_vector(31 downto 0) := (others => '0');
end package Programa_Compilado_pkg;
"""

TESTBENCH = f"""-- ============================================================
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
        while programa_terminado = '0' and ciclos < {MAX_CICLOS} loop
            clk <= '0'; wait for 5 ns;
            clk <= '1'; wait for 5 ns;
            ciclos := ciclos + 1;
        end loop;
        if programa_terminado = '1' then
            report "Programa terminado. Resultado de main (a0) = " &
                   integer'image(to_integer(signed(resultado_main))) &
                   "   Ciclos = " & integer'image(ciclos);
        else
            report "El programa no termino en {MAX_CICLOS} ciclos" severity error;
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
"""


def archivos_vhdl(asm: str) -> dict:
    imagen = ensamblar(asm)
    if imagen.base_datos + len(imagen.datos) > TOPE_PILA - 1024:
        raise ErrorCompilacion("VHDL", f"los datos globales ({len(imagen.datos)} bytes) no caben en la RAM "
                                       f"de 16 KB del procesador (hay que dejar espacio para la pila)")
    return {
        "Programa_Compilado_pkg.vhd": PAQUETE,
        "ROM_Programa.vhd": a_ascii(_rom(imagen)),
        "RAM_Programa.vhd": a_ascii(_ram(imagen)),
        "tb_Programa_Compilado.vhd": TESTBENCH,
    }


def generar(asm: str) -> str:
    partes = ["""-- ############################################################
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
"""]
    for nombre, contenido in archivos_vhdl(asm).items():
        partes.append(f"\n-- ==================== {nombre} ====================\n{contenido}")
    return "".join(partes)


def listado(asm: str, destino: str) -> str:
    return ensamblador_de(destino)(asm).listado_texto()
