# Compilador de C a ensamblador (versión 4.3)

Compilador de un subconjunto de C a ensamblador de **RISC-V**, **ARM** y **MIPS**, con una página web
que muestra cada fase y genera el VHDL con el programa ya cargado para el procesador del repositorio
https://sinai-juarez.github.io/Compilador-Lenguaje-C-a-Lenguaje-Ensamblador-RISC-V-ARM-MIPS-/
(RV32I segmentado en 5 etapas).

En la versión 4.3 **todo el compilador es para ese procesador**: el destino RISC-V usa solo las
instrucciones que tiene, y el VHDL (con cualquier arquitectura) es su ROM y su RAM con el programa.

**Página en línea:** https://sinai-juarez.github.io/Compilador-Lenguaje-C-a-Lenguaje-Ensamblador-RISC-V-ARM-MIPS-/

Proyecto de Arquitectura de Computadoras, Universidad Tecnológica de la Mixteca.

## Abrir la página en tu computadora

```bash
./abrir.sh
```

El script busca un puerto libre y abre el navegador. También se puede hacer a mano:

```bash
cd docs && python3 -m http.server 8000
```

y entrar a `http://localhost:8000/`. Solo hace falta Python 3 y un navegador actual. El compilador
corre dentro del navegador con Pyodide, así que no se necesita ningún servidor especial.

## Usar el compilador desde la terminal

```bash
python3 main.py ejemplos/prueba1.c                    # RISC-V (para RISC-V con Pipelining)
python3 main.py ejemplos/prueba1.c --destino mips     # MIPS
python3 main.py ejemplos/prueba1.c --destino arm      # ARM
python3 main.py ejemplos/prueba1.c --hasta tac        # ver solo una fase
python3 main.py ejemplos/prueba1.c --vhdl             # ROM, RAM y configuration en VHDL
```

Las fases son: análisis léxico, sintáctico y semántico, código intermedio (TAC), generación de
código y ensamblado a código máquina.

## El procesador: "RISC-V con Pipelining"

Ese procesador solo tiene instrucciones tipo R, tipo I, `lw`, `sw` y saltos condicionales. No tiene
`jal`, `jalr`, `lui`, `auipc`, `ecall`, multiplicación, división ni accesos de byte, y su memoria es de
palabras. Con el destino RISC-V el compilador traduce usando solo esas instrucciones:

| Lo que falta en el procesador | Cómo lo resuelve el compilador |
|---|---|
| `jal` / `jalr` (llamadas) | `addi ra, zero, n` + `beq zero, zero, función`; al regresar, una tabla compara `ra` con cada llamada |
| `mul`, `div`, `rem` | rutinas `__mul` y `__divmod` con sumas, restas y corrimientos |
| `lui` (constantes grandes) | `addi` + `slli` + `addi` |
| `lb`, `sb` (`char`) | `lw` / `sw` de la palabra completa y corrimientos con máscara |
| `ecall` (fin) | `sw a0, 0(zero)` y `fin: beq zero, zero, fin` |
| `x28` y `x29` son constantes | el código no los usa |

El ensamblador `compilador/ensambladores/rv32i.py` rechaza cualquier otra instrucción. El VHDL
(`programa_riscv.vhd`) **no modifica ningún archivo de ese procesador**: trae una ROM de
1024 instrucciones, una RAM de 16 KB, un testbench y la `configuration cfg_Programa_Compilado`, que
conecta esa ROM y esa RAM a su `Procesador.vhd` (igual que su `tb_Fibonacci`). En Active-HDL:

```text
acom -2006 programa_riscv.vhd     (después de su compile.do)
asim cfg_Programa_Compilado
run -all
```

El resultado de `main` sale en la consola, en `x10` y en la palabra 0 de la RAM. Con ARM o MIPS, la ROM
lleva el programa compilado a RISC-V. Para probarlo con su
`Procesador.vhd` real en GHDL:

```bash
RUTA_RISCV_PIPELINE=<repo>/RISCV_Pipeline/RISCV_Pipeline/src python3 -m unittest pruebas.test_riscv -v
```

## Qué hay en cada carpeta

| Carpeta | Contenido |
|---|---|
| `compilador/` | El compilador en Python, un archivo por fase, más los generadores, ensambladores y el generador de VHDL |
| `main.py` | Programa para usar el compilador desde la terminal |
| `ejemplos/` | Programas en C de ejemplo |
| `salida/` | Ensamblador, código máquina y VHDL generados a partir de los ejemplos |
| `pruebas/` | Pruebas del compilador (se comparan con `gcc`; el VHDL se puede simular en GHDL con el procesador del repositorio) |
| `docs/` | La página web: `index.html` (la principal), `css/` (estilos), `js/` (JavaScript), `img/` (imágenes), `py/` (puente con Pyodide) y `data/` (el compilador y los ejemplos empaquetados) |
| `pruebas_js/` | Pruebas de la página |
| `herramientas/empaquetar.py` | Vuelve a generar `docs/data/` cuando se cambia el compilador |
| `tarjeta/` | Tarjeta informativa (PDF y fuente en LaTeX) |

## Pruebas

```bash
python3 -m unittest discover -s pruebas -t .
node --test pruebas_js/*.mjs
```

Si se modifica algo en `compilador/`, hay que actualizar la página con:

```bash
python3 herramientas/empaquetar.py
```
