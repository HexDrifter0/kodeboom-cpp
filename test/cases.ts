// Broken / fixed / wrong solutions per level (Spanish source), shared by the level and locale tests.
import { LEVELS } from '../src/levels';

const S = (id: string) => LEVELS.find((l) => l.id === id)!.starter;
const sub = (id: string, a: string, b: string) => { const s = S(id); if (!s.includes(a)) throw new Error(`${id}: ${a}`); return s.replace(a, b); };
const above = (id: string, fn: string) => sub(id, 'int main()', `${fn}\n\nint main()`);
const E = ' << std::endl;';

export const CASES: Record<string, { broken: string; fixed: string; wrong?: string }> = {
  hola: { broken: sub('hola', `${E}\n`, ' << std::endl\n'), fixed: sub('hola', 'Hola, mundo', 'Hola, Kodeboom'), wrong: sub('hola', 'Hola, mundo', 'Hola Kodeboom') },
  variables: {
    broken: sub('variables', '<< vidas <<', '<< vida <<'),
    fixed: sub('variables', `    std::cout << "Vidas: " << vidas${E}`, `    oro += 5;\n    std::cout << "Vidas: " << vidas << ", oro: " << oro${E}`),
    wrong: sub('variables', `    std::cout << "Vidas: " << vidas${E}`, `    std::cout << "Vidas: " << vidas << ", oro: 15"${E}`),
  },
  textos: {
    broken: sub('textos', 'std::cout <<', 'cout <<'),
    fixed: sub('textos', `std::cout << nombre.size()${E}`, `std::cout << nombre << " tiene " << nombre.size() << " letras"${E}`),
    wrong: sub('textos', `std::cout << nombre.size()${E}`, `std::cout << "Boomy tiene 5 letras"${E}`),
  },
  decisiones: {
    broken: S('decisiones').replace(/\}\n$/, ''),
    fixed: sub('decisiones', '    } else {', `    } else if (vidas == 1) {\n        std::cout << "Ultima vida"${E}\n    } else {`),
    wrong: S('decisiones'),
  },
  bucles: {
    broken: sub('bucles', 'i++) {', 'i++ {'),
    fixed: sub('bucles', `    for (int i = 0; i < 3; i++) {\n        std::cout << i${E}\n    }`, `    for (int i = 5; i > 0; i--) {\n        std::cout << i${E}\n    }\n    std::cout << "BOOM!"${E}`),
    wrong: sub('bucles', `    for (int i = 0; i < 3; i++) {\n        std::cout << i${E}\n    }`, `    for (int i = 5; i >= 0; i--) {\n        std::cout << i${E}\n    }\n    std::cout << "BOOM!"${E}`),
  },
  vectores: {
    broken: sub('vectores', 'i < 3', 'i <= 3'),
    fixed: sub('vectores', `    for (int i = 0; i < 3; i++) {\n        std::cout << notas.at(i)${E}\n    }`, `    int total = 0;\n    for (int n : notas) {\n        total += n;\n    }\n    std::cout << "Total: " << total${E}`),
    wrong: sub('vectores', `    for (int i = 0; i < 3; i++) {\n        std::cout << notas.at(i)${E}\n    }`, `    int total = 0;\n    for (int n : notas) {\n        total = n;\n    }\n    std::cout << "Total: " << total${E}`),
  },
  funciones: {
    broken: sub('funciones', 'doble(21)', 'doble(21, 2)'),
    fixed: above('funciones', 'int triple(int x) {\n    return x * 3;\n}'),
    wrong: above('funciones', 'int triple(int x) {\n    return x + 3;\n}'),
  },
  referencias: {
    broken: sub('referencias', 'curar(vidas);', 'curar(3);'),
    fixed: above('referencias', 'void recibir(int& v, int golpe) {\n    v -= golpe;\n}'),
    wrong: above('referencias', 'void recibir(int v, int golpe) {\n    v -= golpe;\n}'),
  },
  clases: {
    broken: sub('clases', '    std::cout << h.verVida()', '    h.vida = 99;\n    std::cout << h.verVida()'),
    fixed: sub('clases', 'public:\n', 'public:\n    void curar() {\n        vida += 1;\n    }\n'),
    wrong: sub('clases', 'public:\n', 'public:\n    void curar() {\n        int v = vida;\n        v += 1;\n    }\n'),
  },
  metodos: {
    broken: sub('metodos', 'h.verVida()', 'h.verVidas()'),
    fixed: sub('metodos', 'public:\n', 'public:\n    bool vivo() {\n        return vida > 0;\n    }\n'),
    wrong: sub('metodos', 'public:\n', 'public:\n    bool vivo() {\n        return vida >= 0;\n    }\n'),
  },
  excepciones: {
    broken: sub('excepciones', 'comprar(50, 30)', 'comprar(10, 30)'),
    fixed: sub('excepciones', `    std::cout << comprar(50, 30)${E}`, `    try {\n        std::cout << comprar(10, 30)${E}\n    } catch (const std::exception& e) {\n        std::cout << "Error: " << e.what()${E}\n    }`),
    wrong: sub('excepciones', `    std::cout << comprar(50, 30)${E}`, `    try {\n        std::cout << comprar(10, 30)${E}\n    } catch (const std::exception& e) {\n        std::cout << "Error"${E}\n    }`),
  },
  punteros: {
    broken: sub('punteros', '(50);\n', '(50);\n    std::unique_ptr<int> copia = oro;\n'),
    fixed: sub('punteros', `    std::cout << *oro${E}`, `    auto cofre = std::move(oro);\n    std::cout << *cofre${E}`),
    wrong: sub('punteros', `    std::cout << *oro${E}`, `    auto cofre = std::move(oro);\n    std::cout << *oro${E}`),
  },
  proyecto: {
    broken: sub('proyecto', 'tienda[0].nombre <<', 'tienda[0].nombres <<'),
    fixed: above('proyecto', 'int total(const std::vector<Objeto>& lista) {\n    int suma = 0;\n    for (const Objeto& o : lista) {\n        suma += o.precio;\n    }\n    return suma;\n}'),
    wrong: above('proyecto', 'int total(const std::vector<Objeto>& lista) {\n    int suma = 0;\n    for (const Objeto& o : lista) {\n        suma = o.precio;\n    }\n    return suma;\n}'),
  },
};
