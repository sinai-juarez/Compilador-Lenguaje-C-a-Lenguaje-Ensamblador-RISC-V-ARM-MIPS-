"""
Compilador de un subconjunto de C a ensamblador RISC-V, ARM y MIPS.

El hardware es el procesador del repositorio "RISC-V con Pipelining"
(github.com/adrianarias2005-toexee/RISC-V-con-Pipelining): RV32I segmentado en 5 etapas
que solo tiene instrucciones tipo R, tipo I, lw/sw y saltos condicionales.

Uso desde Python (por ejemplo, desde la página web):

    from compilador import compilar
    r = compilar(codigo_c, "riscv", vhdl=True)   # "riscv", "arm" o "mips"
    if r["ok"]:
        print(r["ensamblador"])       # ensamblador de la arquitectura elegida
        print(r["vhdl"])              # ROM, RAM y configuration para ese procesador
    else:
        print(r["error"])

Destino "riscv": RISC-V para ese procesador (sin jal, jalr, lui, ecall, mul/div ni bytes).
Su VHDL no trae procesador: trae la ROM, la RAM y una configuration para usar el
Procesador.vhd del repositorio sin cambios. ARM y MIPS son traducciones del mismo
programa; su VHDL es el de ese procesador con el programa compilado a RISC-V.
"""
from compilador.errores import ErrorCompilacion

DESTINOS = ("riscv", "arm", "mips")
EXTENSION = {"riscv": ".s", "arm": ".s", "mips": ".asm"}


def generador(destino):
    if destino == "riscv":
        # RISC-V del procesador "RISC-V con Pipelining" (RV32I sin jal, lui, ecall ni mul)
        from compilador.backends.rv32i import generar
    elif destino == "arm":
        from compilador.backends.arm import generar
    elif destino == "mips":
        from compilador.backends.mips import generar
    else:
        raise ValueError(f"destino desconocido: {destino}")
    return generar


def compilar(codigo: str, destino: str = "riscv", vhdl: bool = False) -> dict:
    """
    Ejecuta todas las fases y devuelve el resultado de cada una:
      ok, error (fase, linea, columna, mensaje), avisos,
      tokens, arbol, tac, ensamblador
      y si vhdl=True: codigo_maquina (listado dirección/palabra/instrucción de la
      arquitectura elegida) y vhdl (SIEMPRE para el procesador "RISC-V con Pipelining";
      si el destino es MIPS o ARM, el programa de la ROM se genera en RISC-V. Si ese
      programa no cabe en su ROM, ARM y MIPS compilan igual, con un aviso y sin VHDL)
    """
    from compilador.arbol import imprimir_arbol
    from compilador.intermedio import generar_tac
    from compilador.lexer import tokenize
    from compilador.parser import parse
    from compilador.semantico import analizar

    r = {"ok": False, "error": None, "avisos": [], "tokens": None,
         "arbol": None, "tac": None, "ensamblador": None, "destino": destino,
         "codigo_maquina": None, "vhdl": None}
    try:
        avisos = []
        tokens = tokenize(codigo, avisos)
        r["tokens"] = [(t.tipo, t.valor, t.linea, t.columna) for t in tokens]
        ast = parse(tokens)
        prog = analizar(ast)
        avisos.extend(prog.avisos)
        r["avisos"] = [{"linea": l, "mensaje": m} for l, m in avisos]
        r["arbol"] = imprimir_arbol(ast)
        tac = generar_tac(prog)
        r["tac"] = str(tac)
        r["ensamblador"] = generador(destino)(tac)
        if vhdl:
            from compilador.backends import vhdl as gen_vhdl
            r["codigo_maquina"] = gen_vhdl.listado(r["ensamblador"], destino)
            if destino == "riscv":
                r["vhdl"] = gen_vhdl.generar(r["ensamblador"])
            else:
                try:
                    r["vhdl"] = gen_vhdl.generar(generador("riscv")(tac))
                except ErrorCompilacion as e:
                    r["avisos"].append({"linea": 0, "mensaje": "no se generó el VHDL del procesador "
                                        f"RISC-V con Pipelining: {e.mensaje}"})
        r["ok"] = True
    except ErrorCompilacion as e:
        r["error"] = {"fase": e.fase, "linea": e.linea, "columna": e.columna,
                      "mensaje": e.mensaje, "texto": str(e)}
    return r
