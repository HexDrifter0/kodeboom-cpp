// The C++ course. Each level: working code -> break it on purpose -> fix it / build something.
import type { RunResult } from './cpp-core';
import { friendly } from './errors';

export interface Stage {
  goal: string;
  check?: string; // C++ statement that prints, run after the learner's main(); its output lands in result.check
  pass: (r: RunResult, code: string) => boolean;
  win: string;
  nudge?: (r: RunResult, code: string) => Nudge;
  nudges?: string[]; // hint texts (Spanish source; translated in locales/)
}
export type Nudge = { i: number; v?: Record<string, string | number> } | null;
const N = (i: number, v?: Record<string, string | number>): Nudge => ({ i, v });

// ---- code words per language (see the JS course for the idea) ----
// tok() translates Spanish words in code, inputs and expected outputs with the
// current language's map. Checks use the same map, so levels stay solvable.
let CODE: Record<string, string> = {};
let CODE_RE: RegExp | null = null;
export function setCodeMap(map: Record<string, string>): void {
  CODE = map;
  const keys = Object.keys(map).sort((a, b) => b.length - a.length).map((k) => k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  CODE_RE = keys.length ? new RegExp(`(?<![\\p{L}\\p{N}_])(?:${keys.join('|')})(?![\\p{L}\\p{N}_])`, 'gu') : null;
}
export const tok = (s: string): string => (CODE_RE ? s.replace(CODE_RE, (m) => CODE[m] ?? m) : s);

export interface Level {
  id: string;
  n: number;
  title: string;
  tag: string;
  learn: string[];
  starter: string;
  breakIt: Stage;
  fixIt: Stage;
  final?: boolean;
}

const kind = (r: RunResult) => (r.error ? friendly(r.error).kind : null);
const ok = (r: RunResult) => !r.error;
const outs = (r: RunResult) => r.logs.filter((l) => l.level === 'log').map((l) => l.text.trim());
const has = (r: RunResult, t: string) => outs(r).includes(t);
const last = (r: RunResult) => outs(r).at(-1);
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
const noComments = (c: string) => c.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');

const L = (o: Omit<Level, 'n'>) => o;

export const LEVELS: Level[] = [
  L({
    id: 'hola', title: 'Hola, C++', tag: 'std::cout',
    learn: ['Un programa en C++ arranca en `int main() { ... }`. Lo de dentro va de arriba abajo.', '`std::cout << "hola" << std::endl;` escribe texto. Los `<<` van "metiendo" cosas en la salida, y `std::endl` es el salto de línea. Casi cada línea acaba en `;`.'],
    starter: '#include <iostream>\n\nint main() {\n    std::cout << "Hola, mundo" << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra el ; del final de la línea del std::cout',
      pass: (r) => kind(r) === 'missing-semicolon',
      win: '¡Primer crash! Un ; y el compilador se planta antes de ejecutar nada.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que diga exactamente: Hola, Kodeboom',
      pass: (r) => ok(r) && has(r, tok('Hola, Kodeboom')),
      win: 'Tu primer programa en C++. El lenguaje de Unreal, Chrome y los juegos que van a 240 fps.',
      nudge: (r) => (ok(r) ? N(0) : null),
      nudges: ['Casi. Tiene que salir justo: Hola, Kodeboom'],
    },
  }),
  L({
    id: 'variables', title: 'Variables', tag: 'int auto',
    learn: ['Tipo y nombre: `int vidas = 3;`. Con `auto` el compilador adivina el tipo: `auto oro = 10;`.', 'Se imprimen encadenando: `std::cout << "Vidas: " << vidas << std::endl;`.'],
    starter: '#include <iostream>\n\nint main() {\n    int vidas = 3;\n    auto oro = 10;\n    std::cout << "Vidas: " << vidas << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: en el std::cout, cambia vidas por vida',
      pass: (r) => kind(r) === 'undefined-var',
      win: 'vida no existe. Para el compilador, una letra cambia todo.',
    },
    fixIt: {
      goal: 'Arréglalo, súmale 5 al oro (oro += 5;) y haz que diga: Vidas: 3, oro: 15',
      pass: (r, c) => ok(r) && has(r, tok('Vidas: 3, oro: 15')) && new RegExp(`\\b${tok('oro')}\\s*(=\\s*${tok('oro')}\\s*\\+|\\+=)`).test(noComments(c)),
      win: 'Variables y << encadenados. Ya sabes hablar con la consola.',
      nudge: (r, c) => (!ok(r) ? null : !new RegExp(`\\b${tok('oro')}\\s*(=\\s*${tok('oro')}\\s*\\+|\\+=)`).test(noComments(c)) ? N(1) : N(0, { got: last(r) ?? '' })),
      nudges: ['Sale "{got}". Tiene que salir: Vidas: 3, oro: 15', 'Suma el oro en el código: oro += 5;'],
    },
  }),
  L({
    id: 'textos', title: 'std::string', tag: 'string size',
    learn: ['Los textos son `std::string` (con `#include <string>`). Se juntan con `+` y se miden con `.size()`.', 'Todo lo de la biblioteca estándar vive en `std`: `std::cout`, `std::string`. Sin el `std::`, el compilador no lo encuentra.'],
    starter: '#include <iostream>\n#include <string>\n\nint main() {\n    std::string nombre = "Boomy";\n    std::cout << nombre.size() << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: quita el std:: de delante de cout (deja solo cout <<)',
      pass: (r) => kind(r) === 'missing-std',
      win: 'cout vive en std. El compilador hasta te dice cómo se llama de verdad.',
    },
    fixIt: {
      goal: 'Arréglalo y haz que diga: Boomy tiene 5 letras (con nombre y .size(), sin escribir el 5 a mano)',
      pass: (r, c) => ok(r) && has(r, tok('Boomy tiene 5 letras')) && /\.size\s*\(/.test(noComments(c)),
      win: 'Strings que saben medirse solos. Un lujo comparado con C.',
      nudge: (r, c) => (!ok(r) ? null : !/\.size\s*\(/.test(noComments(c)) ? N(0) : N(1, { got: last(r) ?? '' })),
      nudges: ['Usa el tamaño: std::cout << nombre << " tiene " << nombre.size() << " letras" << std::endl;', 'Sale "{got}". Tiene que salir: Boomy tiene 5 letras'],
    },
  }),
  L({
    id: 'decisiones', title: 'if, else if, else', tag: 'if else ==',
    learn: ['`if (vidas == 0) { ... } else if (vidas == 1) { ... } else { ... }`. Comparar es `==`.', 'Cada `{` necesita su `}`.'],
    starter: '#include <iostream>\n\nint main() {\n    int vidas = 1;\n    if (vidas == 0) {\n        std::cout << "Game over" << std::endl;\n    } else {\n        std::cout << "Sigue jugando" << std::endl;\n    }\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra la última } del todo (la que cierra main)',
      pass: (r) => kind(r) === 'unclosed-brace',
      win: 'El compilador ha llegado al final y main seguía abierta.',
    },
    fixIt: {
      goal: 'Arréglalo y añade un else if para que, con 1 vida, diga: Ultima vida',
      pass: (r, c) => ok(r) && has(r, tok('Ultima vida')) && /else\s+if/.test(noComments(c)),
      win: 'Tres caminos. Tu programa ya decide solo.',
      nudge: (r, c) => (!ok(r) ? null : !/else\s+if/.test(noComments(c)) ? N(0) : N(1)),
      nudges: ['Añade un else if (vidas == 1) { ... } entre el if y el else.', 'Con vidas = 1 tiene que salir: Ultima vida'],
    },
  }),
  L({
    id: 'bucles', title: 'Bucles for', tag: 'for i--',
    learn: ['`for (int i = 0; i < 3; i++) { ... }` repite 3 veces.', 'Hacia atrás: `for (int i = 5; i > 0; i--)`.'],
    starter: '#include <iostream>\n\nint main() {\n    for (int i = 0; i < 3; i++) {\n        std::cout << i << std::endl;\n    }\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: borra el ) del final del for (deja i++ {)',
      pass: (r) => kind(r) === 'unclosed-paren',
      win: 'Paréntesis abierto, compilador perdido.',
    },
    fixIt: {
      goal: 'Arréglalo y haz una cuenta atrás: 5, 4, 3, 2, 1 (uno por línea) y después BOOM!',
      pass: (r, c) => ok(r) && same(outs(r), ['5', '4', '3', '2', '1', 'BOOM!']) && /\bfor\s*\(/.test(noComments(c)),
      win: '5, 4, 3, 2, 1, BOOM. El bucle favorito de esta casa.',
      nudge: (r) => (!ok(r) ? null : N(0, { got: outs(r).join(', ') })),
      nudges: ['Sale: {got}. Tiene que salir 5, 4, 3, 2, 1 y BOOM! Prueba for (int i = 5; i > 0; i--)'],
    },
  }),
  L({
    id: 'vectores', title: 'std::vector', tag: 'vector at()',
    learn: ['Un `std::vector<int> notas = {7, 5, 9};` es una lista que crece. `.size()` dice cuántos hay y `.push_back(x)` añade.', '`notas.at(i)` comprueba que i existe y lanza un error si no. `notas[i]` no comprueba nada. Para recorrerlo sin líos: `for (int n : notas)`.'],
    starter: '#include <iostream>\n#include <vector>\n\nint main() {\n    std::vector<int> notas = {7, 5, 9};\n    for (int i = 0; i < 3; i++) {\n        std::cout << notas.at(i) << std::endl;\n    }\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia i < 3 por i <= 3',
      pass: (r) => kind(r) === 'out-of-range',
      win: '.at(3) en un vector de 3: excepción out_of_range. Gracias a .at() lo sabes en vez de leer basura.',
    },
    fixIt: {
      goal: 'Arréglalo con un for (int n : notas) que sume las notas para que diga: Total: 21',
      pass: (r, c) => ok(r) && has(r, tok('Total: 21')) && new RegExp(`for\\s*\\(\\s*(int|auto|const\\s+int|const\\s+auto&?)\\s+\\w+\\s*:\\s*${tok('notas')}\\s*\\)`).test(noComments(c)),
      win: 'El for de rango: sin índices, sin salirte. Así se recorre en C++ moderno.',
      nudge: (r, c) => (!ok(r) ? null : !/for\s*\([^;)]*:/.test(noComments(c)) ? N(1) : N(0, { got: last(r) ?? '' })),
      nudges: ['Sale "{got}". Crea int total = 0; antes, suma total += n; dentro e imprime Total: al final.', 'Usa el for de rango: for (int n : notas) { ... }'],
    },
  }),
  L({
    id: 'funciones', title: 'Funciones', tag: 'int f(int x)',
    learn: ['Una función: `int doble(int x) { return x * 2; }`. Tipo que devuelve, nombre y lo que recibe.', 'Se escribe encima de main para que el compilador ya la conozca.'],
    starter: '#include <iostream>\n\nint doble(int x) {\n    return x * 2;\n}\n\nint main() {\n    std::cout << doble(21) << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: llama a doble(21, 2), con un número de más',
      pass: (r) => kind(r) === 'wrong-args',
      win: 'doble pide un número y le das dos. El compilador lleva la cuenta.',
    },
    fixIt: {
      goal: 'Arréglalo y escribe int triple(int x) que devuelva x por 3. La comprobaré yo con triple(7).',
      check: 'std::cout << triple(7)',
      pass: (r) => ok(r) && r.check === '21',
      win: 'Funciones propias. Adiós a copiar y pegar.',
      nudge: (r) => (r.checkError ? N(0) : ok(r) ? N(1, { got: String(r.check) }) : null),
      nudges: ['No encuentro triple. Escríbela encima de main: int triple(int x) { return x * 3; }', 'triple(7) da {got}. Tiene que dar 21.'],
    },
  }),
  L({
    id: 'referencias', title: 'Referencias', tag: 'int& v',
    learn: ['Normalmente una función recibe una copia. Con `&` recibe la variable de verdad: `void curar(int& v) { v += 1; }` cambia la de fuera.', 'Por eso a un `int&` hay que pasarle una variable. Un `5` suelto no se puede cambiar.'],
    starter: '#include <iostream>\n\nvoid curar(int& v) {\n    v += 1;\n}\n\nint main() {\n    int vidas = 3;\n    curar(vidas);\n    std::cout << vidas << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia curar(vidas); por curar(3);',
      pass: (r) => kind(r) === 'ref-bind',
      win: 'curar quiere cambiar algo, y a un 3 no hay quien lo cambie.',
    },
    fixIt: {
      goal: 'Arréglalo y escribe void recibir(int& v, int golpe) que reste golpe a v. La comprobaré yo con 10 y 4.',
      check: 'int kb_v = 10; recibir(kb_v, 4); std::cout << kb_v',
      pass: (r) => ok(r) && r.check === '6',
      win: 'Referencias: cambiar cosas de fuera sin punteros ni asteriscos.',
      nudge: (r) => (r.checkError ? N(0) : ok(r) ? N(1, { got: String(r.check) }) : null),
      nudges: ['No encuentro recibir(int&, int). Escríbela encima de main: void recibir(int& v, int golpe) { v -= golpe; }', 'Después de recibir, el 10 vale {got}. Tiene que valer 6. ¿Le has puesto el & a v?'],
    },
  }),
  L({
    id: 'clases', title: 'Clases y private', tag: 'class public',
    learn: ['Una `class` agrupa datos y funciones. Lo que va en `private:` solo lo toca la propia clase; lo de `public:`, todo el mundo.', 'Así nadie te pone la vida a -500 desde fuera: la cambias con métodos como `curar()`.'],
    starter: '#include <iostream>\n\nclass Heroe {\nprivate:\n    int vida = 5;\npublic:\n    int verVida() {\n        return vida;\n    }\n};\n\nint main() {\n    Heroe h;\n    std::cout << h.verVida() << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: en main, antes del std::cout, añade h.vida = 99;',
      pass: (r) => kind(r) === 'private-member',
      win: 'vida es privada. La clase se defiende sola: eso es la encapsulación.',
    },
    fixIt: {
      goal: 'Arréglalo y añade un método público void curar() que sume 1 a la vida. La comprobaré yo.',
      check: 'Heroe kb_h; kb_h.curar(); kb_h.curar(); std::cout << kb_h.verVida()',
      pass: (r) => ok(r) && r.check === '7',
      win: 'Datos privados, métodos públicos. Así se diseñan las clases.',
      nudge: (r) => (r.checkError ? N(0) : ok(r) ? N(1, { got: String(r.check) }) : null),
      nudges: ['No encuentro curar(). Escríbelo dentro de la clase, bajo public: void curar() { vida += 1; }', 'Con 5 de vida y dos curar() sale {got}. Tiene que salir 7.'],
    },
  }),
  L({
    id: 'metodos', title: 'Constructores', tag: 'Heroe(int v)',
    learn: ['Un constructor se llama como la clase y prepara el objeto al crearlo: `Heroe(int v) : vida(v) {}`.', 'Luego creas uno con su vida: `Heroe h(10);`. Si llamas a un método que no existe, el compilador te avisa.'],
    starter: '#include <iostream>\n\nclass Heroe {\n    int vida;\npublic:\n    Heroe(int v) : vida(v) {}\n    int verVida() {\n        return vida;\n    }\n};\n\nint main() {\n    Heroe h(10);\n    std::cout << h.verVida() << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia h.verVida() por h.verVidas()',
      pass: (r) => kind(r) === 'undefined-member',
      win: 'Heroe no tiene verVidas. Fíjate que el compilador te sugiere el bueno.',
    },
    fixIt: {
      goal: 'Arréglalo y añade un método bool vivo() que devuelva true si la vida es mayor que 0. La comprobaré yo.',
      check: 'Heroe kb_a(3); Heroe kb_b(0); std::cout << kb_a.vivo() << kb_b.vivo()',
      pass: (r) => ok(r) && r.check === '10',
      win: 'Constructor + métodos: ya haces objetos que se cuidan solos.',
      nudge: (r) => (r.checkError ? N(0) : ok(r) ? N(1, { got: String(r.check) }) : null),
      nudges: ['No encuentro vivo(). Escríbelo bajo public: bool vivo() { return vida > 0; }', 'Con 3 y 0 de vida sale "{got}". Tiene que salir "10" (true y false).'],
    },
  }),
  L({
    id: 'excepciones', title: 'Excepciones', tag: 'throw try catch',
    learn: ['Cuando algo va mal, una función puede `throw std::runtime_error("no te llega");` (con `#include <stdexcept>`).', 'Si nadie lo atrapa, el programa se muere. Para atraparlo: `try { ... } catch (const std::exception& e) { std::cout << e.what(); }`.'],
    starter: '#include <iostream>\n#include <stdexcept>\n\nint comprar(int oro, int precio) {\n    if (precio > oro) {\n        throw std::runtime_error("no te llega");\n    }\n    return oro - precio;\n}\n\nint main() {\n    std::cout << comprar(50, 30) << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: cambia comprar(50, 30) por comprar(10, 30)',
      pass: (r) => kind(r) === 'uncaught',
      win: 'Excepción lanzada, nadie la atrapa, programa muerto. Toca poner red.',
    },
    fixIt: {
      goal: 'Deja comprar(10, 30), pero envuélvelo en try/catch y que diga: Error: no te llega',
      pass: (r, c) => ok(r) && has(r, tok('Error: no te llega')) && /\btry\b/.test(noComments(c)) && /\bcatch\b/.test(noComments(c)),
      win: 'Error atrapado y explicado. El programa sigue vivo.',
      nudge: (r, c) => (!ok(r) ? null : !/\bcatch\b/.test(noComments(c)) ? N(0) : N(1, { got: last(r) ?? '' })),
      nudges: ['Pon try { ... } alrededor y catch (const std::exception& e) { std::cout << "Error: " << e.what() << std::endl; }', 'Sale "{got}". Tiene que salir: Error: no te llega'],
    },
  }),
  L({
    id: 'punteros', title: 'Smart pointers', tag: 'unique_ptr move',
    learn: ['Con `new` pides memoria y con `delete` la devuelves; si se te olvida, fuga. En C++ moderno usas `std::make_unique<int>(3)` (con `#include <memory>`) y se libera solo.', 'Un `std::unique_ptr` tiene un único dueño: no se copia. Se pasa a otro con `std::move`, y el viejo queda vacío.'],
    starter: '#include <iostream>\n#include <memory>\n\nint main() {\n    std::unique_ptr<int> oro = std::make_unique<int>(50);\n    std::cout << *oro << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: debajo de la primera línea, añade std::unique_ptr<int> copia = oro;',
      pass: (r) => kind(r) === 'deleted-copy',
      win: 'Un unique_ptr no se copia: solo puede haber un dueño. El compilador no te deja hacer trampas.',
    },
    fixIt: {
      goal: 'Arréglalo: pásalo con std::move a otro unique_ptr llamado cofre e imprime *cofre. Tiene que salir: 50',
      pass: (r, c) => ok(r) && has(r, '50') && /std::move\s*\(/.test(noComments(c)) && new RegExp(`\\*\\s*${tok('cofre')}\\b`).test(noComments(c)),
      win: 'Memoria con dueño, que se libera sola. Adiós a los delete olvidados.',
      nudge: (r) => (!ok(r) ? null : N(0)),
      nudges: ['Haz auto cofre = std::move(oro); y luego std::cout << *cofre << std::endl; (no uses *oro después: queda vacío).'],
    },
  }),
  L({
    id: 'proyecto', title: 'Proyecto: la tienda del héroe', tag: 'todo junto', final: true,
    learn: ['Proyecto final: un `struct Objeto { std::string nombre; int precio; };` y un `std::vector<Objeto>` con la tienda.', 'Tu trabajo: `int total(const std::vector<Objeto>& lista)` que sume los precios. Con la lista vacía tiene que dar 0.'],
    starter: '#include <iostream>\n#include <string>\n#include <vector>\n\nstruct Objeto {\n    std::string nombre;\n    int precio;\n};\n\nint main() {\n    std::vector<Objeto> tienda = {{"Espada", 50}, {"Escudo", 30}, {"Pocion", 5}};\n    std::cout << tienda[0].nombre << ": " << tienda[0].precio << std::endl;\n    return 0;\n}\n',
    breakIt: {
      goal: 'Rómpelo: en el std::cout, cambia tienda[0].nombre por tienda[0].nombres',
      pass: (r) => kind(r) === 'undefined-member',
      win: 'Objeto no tiene nombres. El compilador te dice el bueno.',
    },
    fixIt: {
      goal: 'Arréglalo y escribe int total(const std::vector<Objeto>& lista) encima de main. La comprobaré yo con varias listas.',
      check: 'std::vector<Objeto> kb_l = {{"a", 5}, {"b", 7}, {"c", 9}}; std::vector<Objeto> kb_u = {{"a", 5}}; std::cout << total(kb_l) << " " << total(kb_u) << " " << total({})',
      pass: (r) => ok(r) && r.check === '21 5 0',
      win: 'Structs, vectores, referencias y funciones, juntos. Ya sabes C++ del que se usa de verdad.',
      nudge: (r) => (r.checkError ? N(0) : ok(r) ? N(1, { got: String(r.check) }) : null),
      nudges: ['No encuentro total. Escríbela encima de main: int total(const std::vector<Objeto>& lista) { ... }', 'Para (5, 7, 9), (5) y una lista vacía da "{got}". Tiene que dar "21 5 0". Recorre con for (const Objeto& o : lista).'],
    },
  }),
].map((l, i) => ({ ...l, n: i + 1 }));

export interface LevelText {
  title: string;
  tag: string;
  learn: string[];
  breakGoal: string;
  breakWin: string;
  fixGoal: string;
  fixWin: string;
  breakNudges?: string[];
  fixNudges?: string[];
}
export type LevelsPack = Record<string, LevelText>;

export function textOf(l: Level): LevelText {
  return {
    title: l.title, tag: l.tag, learn: l.learn,
    breakGoal: l.breakIt.goal, breakWin: l.breakIt.win, fixGoal: l.fixIt.goal, fixWin: l.fixIt.win,
    ...(l.breakIt.nudges ? { breakNudges: l.breakIt.nudges } : {}),
    ...(l.fixIt.nudges ? { fixNudges: l.fixIt.nudges } : {}),
  };
}

export function localizeLevels(pack: LevelsPack | null, code: Record<string, string>): Level[] {
  setCodeMap(code);
  return LEVELS.map((l) => {
    const t = pack?.[l.id] ?? textOf(l);
    const st = (s: Stage, goal: string, win: string, nudges?: string[]): Stage => ({
      ...s, goal, win, check: s.check && tok(s.check), nudges: nudges ?? s.nudges,
    });
    return {
      ...l, title: t.title, tag: t.tag, learn: t.learn, starter: tok(l.starter),
      breakIt: st(l.breakIt, t.breakGoal, t.breakWin, t.breakNudges),
      fixIt: st(l.fixIt, t.fixGoal, t.fixWin, t.fixNudges),
    };
  });
}

export function nudgeText(st: Stage, n: Nudge): string | null {
  if (!n) return null;
  const s = st.nudges?.[n.i];
  return s ? s.replace(/\{(\w+)\}/g, (m, k: string) => (n.v && k in n.v ? String(n.v[k]) : m)) : null;
}
