// Friendly "colega" error engine for C++: maps real g++ errors and AddressSanitizer / UBSan reports to a friendly line + hint.
// The real error is always shown too (small), so people learn to read it.

export interface RawError {
  name: string;
  message: string;
  line?: number;
}

export interface FriendlyError {
  kind: string;
  title: string;
  hint: string;
  real: string;
  line?: number;
}

type M = RegExpMatchArray | null;
interface Rule {
  kind: string;
  test: (e: RawError) => RegExpMatchArray | boolean | null;
  vars?: (m: M, e: RawError) => Record<string, string>;
}

export interface ErrText {
  title: string;
  hint: string;
  [variant: string]: string;
}
export type ErrPack = Record<string, ErrText>;

// Spanish is the source. Other languages come in through setErrorPack().
export const ES_ERRORS: ErrPack = {
  timeout: { title: 'Tu programa no termina nunca. Lo han cortado a los 20 segundos.', hint: 'Un bucle infinito. Mira la condición del while o del for: ¿cambia algo dentro para que algún día sea falsa?' },
  output: { title: 'Tu programa escupe texto sin parar. Han cortado la manguera.', hint: 'Seguramente un bucle infinito con un std::cout dentro.' },
  server: { title: 'El compilador (Compiler Explorer) no contesta ahora mismo. No es culpa de tu código.', hint: 'Espera unos segundos y dale otra vez. Si sigue igual, revisa tu conexión.' },
  'too-long': { title: 'Ese código es larguísimo. Aquí el máximo son 20.000 caracteres.', hint: 'Quita lo que no uses. Para aprender, programas cortos.' },
  'missing-main': { title: 'No hay main. Todo programa en C++ empieza en int main().', hint: 'Mira si lo has escrito bien: main, en minúsculas, sin letras cambiadas.' },
  'unclosed-string': { title: 'Te has dejado unas comillas abiertas. Un texto empieza con " y acaba con ".', hint: 'Busca el texto de esa línea y cierra las comillas.' },
  'missing-semicolon': { title: 'Falta un punto y coma. En C++ casi cada línea acaba en ;', hint: 'Mira el final de la línea de antes de la marcada: el compilador se da cuenta en la siguiente.' },
  'unclosed-brace': { title: 'Queda una llave { sin cerrar.', hint: 'Cada { necesita su }. El compilador llega al final del archivo esperando una.' },
  'unclosed-paren': { title: 'Has abierto un paréntesis y no lo cierras.', hint: 'Cada ( necesita su ). Mira la línea marcada.' },
  syntax: { title: 'El compilador no entiende cómo está escrita esa línea.', hint: 'Suele ser algo que sobra o falta: un paréntesis, una coma, un valor después de un +. El mensaje de abajo dice qué esperaba.' },
  'missing-std': { title: '{name} vive dentro de std. Hay que llamarlo {did}.', hint: 'Lo de la biblioteca estándar lleva delante std:: (std::cout, std::string, std::vector).' },
  'undefined-var': { title: 'Estás usando {name}, pero no existe aquí (o no lo has escrito igual).', hint: 'Declara antes de usar: int {name} = 0; Las mayúsculas cuentan. Si es una función, escríbela encima de main o revisa su #include.' },
  'not-in-std': { title: 'std no tiene nada que se llame {name}.', hint: 'Mira cómo se escribe, o qué #include le falta arriba.' },
  'undefined-member': { title: '{cls} no tiene nada que se llame {name}.', hint: 'Mira cómo se llama en la clase, letra a letra.{did}' },
  'private-member': { title: '{name} es privado: solo lo puede tocar la propia clase.', hint: 'Así funciona la encapsulación. Pon public: encima, o mejor, usa un método de la clase que lo cambie.' },
  'wrong-args': { title: 'A {fn}() le pasas {what}.', hint: 'Mira cuántos valores pide la función y pásale exactamente esos, en orden.' },
  'already-defined': { title: 'Ya tienes algo que se llama {name}. No puedes declararlo dos veces.', hint: 'Para cambiarlo, quita el tipo de delante: {name} = ...;' },
  'const-assign': { title: '{name} es const: no se puede cambiar.', hint: 'Para eso sirve const. Si de verdad tiene que cambiar, quítale el const.' },
  'ref-bind': { title: 'Una referencia (&) necesita una variable, no un valor suelto.', hint: 'Si la función recibe int&, va a cambiar lo que le pases: pásale una variable (int x = 5; curar(x);), no un 5.' },
  'deleted-copy': { title: 'Un unique_ptr no se puede copiar: solo puede tener un dueño.', hint: 'Para pasarlo a otro, muévelo: auto b = std::move(a); Después de eso, a queda vacío.' },
  'no-operator': { title: 'No se puede usar {op} con eso: {what}.', hint: 'std::cout no sabe imprimir un vector entero, por ejemplo. Recórrelo e imprime cada elemento.' },
  abstract: { title: 'No puedes crear un {name} directamente: es una clase abstracta.', hint: 'Tiene métodos = 0 sin hacer. Crea una clase hija que los implemente.' },
  'auto-init': { title: 'auto necesita un valor para adivinar el tipo.', hint: 'auto x = 5; vale. auto x; solo, no.' },
  incompatible: { title: 'Tipos que no encajan: {what}.', hint: 'Mira qué tipo pide ese sitio y qué le estás dando.' },
  'out-of-range': { title: 'Te has salido del vector, y .at() te ha pillado: {what}.', hint: 'Un vector de N elementos va de 0 a N-1. Usa v.size() en vez de un número a mano.' },
  uncaught: { title: 'Se ha lanzado una excepción y nadie la ha atrapado: {what}.', hint: 'Envuélvelo en try { ... } catch (const std::exception& e) { ... } y decide qué hacer con el error.' },
  'array-index': { title: 'Te has salido del array: {what}.', hint: 'Si tiene N casillas, van de 0 a N-1.' },
  'null-pointer': { title: 'Has usado un puntero vacío (nullptr): no apunta a nada.', hint: 'Antes de usar *p, comprueba que no sea nullptr. Ojo: un unique_ptr movido queda vacío.' },
  'div-zero': { title: 'División entre cero. Ni C++ ni nadie sabe hacer eso.', hint: 'Comprueba que el divisor no sea 0 antes de dividir.' },
  'buffer-overflow': { title: 'Te has salido de la memoria: {where}.', hint: 'Con [] C++ no comprueba nada. Usa .at(), o v.size() en el bucle.' },
  'use-after-free': { title: 'Has usado memoria después de liberarla con delete.', hint: 'Después de delete p, esa memoria ya no es tuya. Mejor aún: usa std::unique_ptr y olvídate de delete.' },
  'double-free': { title: 'Has liberado la misma memoria dos veces.', hint: 'Cada new, un solo delete. O usa std::unique_ptr, que lo hace por ti.' },
  leak: { title: 'Fuga de memoria: has hecho new y nunca delete.', hint: 'Usa std::make_unique: libera la memoria solo cuando ya no hace falta.' },
  'stack-overflow': { title: 'Stack overflow: una función se llama a sí misma sin parar.', hint: 'Una función recursiva necesita un caso base que pare: if (n == 0) return ...;' },
  overflow: { title: 'El número se ha salido de lo que cabe en un int: {what}.', hint: 'Un int llega hasta 2147483647. Para más, usa long long.' },
  exception: { title: 'Tu programa ha petado en marcha: "{msg}".', hint: 'Lee la línea marcada y la de antes. Suele ser memoria o un puntero.' },
  unknown: { title: 'Algo raro ha pasado y ni yo sé muy bien qué. Pasa hasta en las mejores familias.', hint: 'Deshaz lo último que cambiaste y prueba otra vez.' },
};

let TEXT: ErrPack = ES_ERRORS;
export function setErrorPack(p: ErrPack): void {
  TEXT = p;
}
const fillT = (s: string, v: Record<string, string>) => s.replace(/\{(\w+)\}/g, (x, k: string) => v[k] ?? x);
const g1 = (k: string) => (m: M) => ({ [k]: m?.[1] ?? '' });
const rt = (re: RegExp) => (e: RawError) => (e.name === 'Exception' ? e.message.match(re) : null);
const comp = (re: RegExp) => (e: RawError) => (e.name === 'CompileError' ? e.message.match(re) : null);

export const RULES: Rule[] = [
  { kind: 'timeout', test: (e) => e.name === 'Timeout' },
  { kind: 'output', test: (e) => e.name === 'Output' },
  { kind: 'server', test: (e) => e.name === 'Server' },
  { kind: 'too-long', test: comp(/^kodeboom: code too long/) },
  { kind: 'missing-main', test: comp(/undefined reference to `main'/) },
  { kind: 'unclosed-string', test: comp(/missing terminating " character/) },
  { kind: 'missing-semicolon', test: comp(/expected ';' before|expected ',' or ';' before/) },
  { kind: 'unclosed-brace', test: comp(/expected declaration or statement at end of input|expected '\}' at end of input/) },
  { kind: 'unclosed-paren', test: comp(/expected '\)' before/) },
  { kind: 'missing-std', test: comp(/'(\w+)' was not declared in this scope; did you mean '(std::\w+)'\?/), vars: (m) => ({ name: m?.[1] ?? '', did: m?.[2] ?? '' }) },
  { kind: 'undefined-var', test: comp(/'(\w+)' was not declared in this scope/), vars: g1('name') },
  { kind: 'not-in-std', test: comp(/'(\w+)' is not a member of 'std'/), vars: g1('name') },
  { kind: 'private-member', test: comp(/'[^']*?(\w+)' is (?:private|protected) within this context/), vars: g1('name') },
  { kind: 'undefined-member', test: comp(/'([^']+)'(?: \{aka '([^']+)'\})? has no member named '(\w+)'(?:; did you mean '(\w+)'\?)?/), vars: (m) => ({ cls: m?.[2] ?? m?.[1] ?? '', name: m?.[3] ?? '', did: m?.[4] ? ` → ${m[4]}?` : '' }) },
  { kind: 'wrong-args', test: comp(/too (few|many) arguments to function '(?:[\w:<>]+ )?(\w+)\(/), vars: (m) => ({ fn: m?.[2] ?? '', what: m?.[1] === 'few' ? 'menos valores de los que pide' : 'más valores de los que pide' }) },
  { kind: 'already-defined', test: comp(/redeclaration of '(?:[\w:<>]+ )?(\w+)'|redefinition of '(?:[\w:<>]+ )?(\w+)'/), vars: (m) => ({ name: m?.[1] ?? m?.[2] ?? '' }) },
  { kind: 'const-assign', test: comp(/assignment of read-only (?:variable|location|member) '?(\w+)/), vars: g1('name') },
  { kind: 'ref-bind', test: comp(/cannot bind non-const lvalue reference/) },
  { kind: 'deleted-copy', test: comp(/use of deleted function 'std::unique_ptr/) },
  { kind: 'no-operator', test: comp(/no match for '(operator\S+)' \(operand types are (.*)\)$/), vars: (m) => ({ op: m?.[1] ?? '', what: (m?.[2] ?? '').replace(/ \{aka [^}]*\}/g, '') }) },
  { kind: 'abstract', test: comp(/to be of abstract type '(\w+)'/), vars: g1('name') },
  { kind: 'auto-init', test: comp(/declaration of 'auto \w+' has no initializer/) },
  { kind: 'incompatible', test: comp(/((?:invalid )?conversion from '[^']+' to (?:non-scalar type )?'[^']+'|cannot convert '[^']+' to '[^']+')/), vars: (m) => ({ what: (m?.[1] ?? '').replace(/ \{aka [^}]*\}/g, '') }) },
  { kind: 'syntax', test: (e) => e.name === 'CompileError' && /expected|stray|before/.test(e.message) },
  { kind: 'out-of-range', test: rt(/^uncaught std::out_of_range: (.*)$/), vars: g1('what') },
  { kind: 'uncaught', test: rt(/^uncaught (.*)$/), vars: g1('what') },
  { kind: 'array-index', test: rt(/runtime error: (index -?\d+ out of bounds for type '[^']+')/), vars: g1('what') },
  { kind: 'null-pointer', test: rt(/null pointer|SEGV on unknown address 0x0{6,}/) },
  { kind: 'div-zero', test: rt(/division by zero|: FPE/) },
  { kind: 'buffer-overflow', test: rt(/AddressSanitizer: (stack|heap|global)-buffer-overflow/), vars: (m) => ({ where: m?.[1] === 'heap' ? 'en memoria dinámica (un vector o un new)' : m?.[1] === 'global' ? 'en una variable global' : 'en una variable local' }) },
  { kind: 'use-after-free', test: rt(/heap-use-after-free/) },
  { kind: 'double-free', test: rt(/attempting double-free/) },
  { kind: 'leak', test: rt(/LeakSanitizer: detected memory leaks/) },
  { kind: 'stack-overflow', test: rt(/AddressSanitizer: stack-overflow/) },
  { kind: 'overflow', test: rt(/runtime error: (signed integer overflow: .*)$/), vars: g1('what') },
  { kind: 'exception', test: (e) => (e.name === 'Exception' ? e.message.match(/^(.*)$/s) : null), vars: (m) => ({ msg: (m?.[1] ?? '').split('\n')[0] }) },
];

export function friendly(e: RawError): FriendlyError {
  const real = e.name === 'Timeout' ? 'timeout' : e.message || e.name;
  for (const r of RULES) {
    const res = r.test(e);
    if (res) {
      const mm = typeof res === 'object' ? res : null;
      const v = r.vars?.(mm, e) ?? {};
      const t = TEXT[r.kind] ?? ES_ERRORS[r.kind];
      return { kind: r.kind, title: fillT(t.title, v), hint: fillT(t.hint, v), real, line: e.line };
    }
  }
  const u = TEXT.unknown ?? ES_ERRORS.unknown;
  return { kind: 'unknown', title: u.title, hint: u.hint, real, line: e.line };
}
