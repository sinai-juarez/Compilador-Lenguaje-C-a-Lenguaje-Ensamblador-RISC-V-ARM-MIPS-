// Título, descripción, entrada y salida de cada ejemplo, por nombre de archivo.
// Los programas no leen datos (no se admite scanf): la entrada es el valor fijo del código y la salida es
// el valor que devuelve main (queda en x10). Valores verificados con el intérprete TAC y con gcc.
// Aparte de data/ejemplos.json porque herramientas/empaquetar.py regenera ese archivo.
export const INFO_EJEMPLOS = {
  "collatz.c": {
    titulo: "Pasos de la secuencia de Collatz",
    descripcion: "Cuenta los pasos que tarda la secuencia 3n+1 en llegar a 1",
    entrada: "n = 27", salida: "111 (también lo imprime)",
    flujo: { tipo: "trayectoria", inicio: 27 },
  },
  "prueba1.c": {
    titulo: "Suma de dos enteros",
    descripcion: "Suma dos números con una función si el primero no es mayor que el segundo",
    entrada: "x = 5, y = 10", salida: "15",
    flujo: { tipo: "pasos", filas: [[["x", "5"], ["y", "10"], ["¿x ≤ y?", "sí"], ["suma(5, 10)", "15"]]], nota: "x = suma(x, y) solo se ejecuta si x ≤ y" },
  },
  "01_aritmetica.c": {
    titulo: "Operaciones aritméticas y de bits",
    descripcion: "Acumula sumas, restas, productos, divisiones, residuos, operaciones bit a bit y corrimientos",
    entrada: "a = 17, b = 5", salida: "216",
    flujo: { tipo: "acumulador", final: 216, pasos: [["a+b", 22], ["a−b", 34], ["a×b", 119], ["a/b", 122], ["a%b", 124], ["−a/b", 121], ["−a%b", 119], ["& | ^", 161], ["<< >>", 221], ["~b+1", 216]], nota: "r después de cada operación (a = 17, b = 5) · resultado 216" },
  },
  "02_comparaciones.c": {
    titulo: "Comparaciones en binario",
    descripcion: "Evalúa nueve comparaciones y forma un número binario con sus resultados",
    entrada: "a = 3, b = 7", salida: "339 (101010011₂)",
    flujo: { tipo: "bits", valor: 339, comparaciones: [["a<b", 1], ["a>b", 0], ["a<=3", 1], ["b>=8", 0], ["a==3", 1], ["a!=3", 0], ["!a", 0], ["a&&b", 1], ["0||b", 1]] },
  },
  "03_ciclos.c": {
    titulo: "Ciclos for, while y do-while",
    descripcion: "Acumula valores con los tres tipos de ciclo, con break y continue",
    entrada: "s = 0", salida: "59",
    flujo: { tipo: "acumulador", final: 59, pasos: [["for 0..9", 45], ["while +2×5", 55], ["do-while", 50], ["for impares", 59]], nota: "s después de cada ciclo · break en k = 7, continue en los pares · resultado 59" },
  },
  "04_recursion.c": {
    titulo: "Factorial, Fibonacci y MCD",
    descripcion: "Calcula 5! (120), el décimo término de Fibonacci (55) y el MCD de 48 y 36 (12)",
    entrada: "5, 10, (48, 36)", salida: "187",
    flujo: { tipo: "recursion" },
  },
  "05_arreglos.c": {
    titulo: "Ordenamiento burbuja",
    descripcion: "Ordena un arreglo de menor a mayor y combina sus valores",
    entrada: "{5, 3, 8, 1, 9, 2, 7, 4}", salida: "102",
    flujo: { tipo: "ordenar", antes: [5, 3, 8, 1, 9, 2, 7, 4], nota: "suma = suma × 3 + datos[i] → 4929, más local {10, 20, 0, 0, 7} → 4966 mód 256 = 102" },
  },
  "06_punteros.c": {
    titulo: "Intercambio y suma con punteros",
    descripcion: "Intercambia dos variables y recorre un arreglo mediante punteros",
    entrada: "x = 3, y = 40, {1, 2, 3, 4}", salida: "73",
    flujo: { tipo: "punteros" },
  },
  "07_char_cadenas.c": {
    titulo: "Longitud de cadenas",
    descripcion: "Mide \"Hola mundo\", \"abc\" y \"xyz\", y comprueba que un char con 127 pasa a −128 al sumarle 1",
    entrada: "\"Hola mundo\", \"abc\"", salida: "188",
    flujo: { tipo: "cadenas" },
  },
  "08_matrices.c": {
    titulo: "Multiplicación de matrices 3×3",
    descripcion: "Eleva al cuadrado una matriz y suma las trazas y los tamaños en bytes",
    entrada: "{{1,2,3},{4,5,6},{7,8,9}}", salida: "60 (316 mód 256)",
    flujo: { tipo: "matrices", m: [[1, 2, 3], [4, 5, 6], [7, 8, 9]] },
  },
  "09_globales_ambitos.c": {
    titulo: "Variables globales y ámbitos",
    descripcion: "Una variable local oculta a una global del mismo nombre mientras se modifica un contador global",
    entrada: "contador = 100", salida: "228",
    flujo: { tipo: "acumulador", final: 228, pasos: [["+= 20", 120], ["+10", 130], ["−= ++x", 119], ["<<= 1", 238], ["|= 1", 239], ["− x", 228]], nota: "contador global después de cada paso (x local = 11 al final) · resultado 228" },
  },
  "10_cortocircuito.c": {
    titulo: "Evaluación en cortocircuito",
    descripcion: "Cuenta las llamadas dentro de && y || para comprobar que no se evalúa la segunda condición cuando no hace falta",
    entrada: "—", salida: "53 (4 llamadas)",
    flujo: { tipo: "cortocircuito" },
  },
  "11_arreglo_grande.c": {
    titulo: "Criba de Eratóstenes",
    descripcion: "Cuenta los números primos menores que 1000 usando un arreglo grande",
    entrada: "n = 1000", salida: "267 (168 primos + 99)",
    flujo: { tipo: "criba" },
  },
  "12_muchos_param.c": {
    titulo: "Función con cuatro parámetros",
    descripcion: "Une cuatro dígitos en un número (1, 2, 3, 4 → 1234) con llamadas anidadas",
    entrada: "1, 2, 3, 4", salida: "61 (6205 mód 256)",
    flujo: { tipo: "pasos", filas: [[["combinar(1,2,3,4)", "1234"], ["combinar(0,0,0,7)", "7"], ["combinar(4,9,7,1)", "4971"]], [["v + w", "6205"], ["mód 256", "61"]]], nota: "a × 1000 + b × 100 + c × 10 + d" },
  },
  "13_ciclo_largo.c": {
    titulo: "Ciclo con cuerpo extenso",
    descripcion: "Un ciclo de 400 operaciones. En RISC-V ocupa 16 014 instrucciones y no cabe en la ROM de 1024 palabras; en ARM y MIPS se compila sin problema",
    entrada: "—", salida: "7",
    flujo: { tipo: "ciclo" },
  },
  "14_switch.c": {
    titulo: "switch con casos compartidos",
    descripcion: "Clasifica los números del 0 al 11 según su residuo entre 5, con casos que comparten código, default y continue",
    entrada: "0…11", salida: "126",
    flujo: { tipo: "tablaSwitch", total: 126, filas: [[0, 10], [1, 23], [2, 23], [3, 3], [4, -1], [5, 10], [6, 23], [7, null], [8, 3], [9, -1], [10, 10], [11, 23]] },
  },
  "15_collatz_define.c": {
    titulo: "Collatz con #define y printf",
    descripcion: "Recorre la secuencia desde 27, imprime cada valor y registra el máximo",
    entrada: "n = 27", salida: "127 (111 pasos + máximo 9232, mód 256)",
    flujo: { tipo: "trayectoria", inicio: 27, nota: "imprime los 111 valores · (111 pasos + máximo 9232) mód 256 = 127" },
  },
  "16_switch_char.c": {
    titulo: "Conteo de vocales",
    descripcion: "Cuenta las vocales de \"hola procesador segmentado\" con un switch sobre caracteres",
    entrada: "\"hola procesador segmentado\"", salida: "319 (10 vocales × 10 + 219)",
    flujo: { tipo: "vocales", texto: "hola procesador segmentado" },
  },
};
