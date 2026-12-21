import { describe, expect, it } from 'vitest';
import { friendly, RULES, ES_ERRORS } from '../src/errors';
import { parseResult, request, sourceFor } from '../src/cpp-core';
import { Runner } from '../src/runner';
import { runC } from './harness';

const H = '#include <iostream>\n#include <string>\n#include <vector>\n#include <memory>\n#include <stdexcept>\n\n';
const M = (b: string, pre = '') => `${H}${pre}int main() {\n${b}\n    return 0;\n}\n`;
// Real C++ snippets -> the friendly kind they must map to (real g++ / ASan / UBSan output from Compiler Explorer).
const SNIPPETS: [string, string][] = [
  [`${H}int mian() {\n    return 0;\n}\n`, 'missing-main'],
  [M('    std::cout << "hola;'), 'unclosed-string'],
  [M('    std::cout << "hola" << std::endl'), 'missing-semicolon'],
  [`${H}int main() {\n    if (true) {\n        std::cout << 1;\n    return 0;\n}\n`, 'unclosed-brace'],
  [M('    std::cout << (1 + 2;'), 'unclosed-paren'],
  [M('    std::cout << 1 +;'), 'syntax'],
  [M('    cout << "hola";'), 'missing-std'],
  [M('    std::cout << vidas;'), 'undefined-var'],
  [M('    std::cout << std::strlen("a");'), 'not-in-std'],
  [M('    Heroe h;\n    h.vida = 3;', 'class Heroe {\n    int vida = 5;\n};\n'), 'private-member'],
  [M('    Heroe h;\n    h.curar();', 'class Heroe {\npublic:\n    int vida = 5;\n};\n'), 'undefined-member'],
  [M('    std::vector<Heroe> v(1);\n    std::cout << v[0].vidas;', 'struct Heroe {\n    int vida = 5;\n};\n'), 'undefined-member'],
  [M('    std::cout << doble(2, 3);', 'int doble(int x) { return x * 2; }\n'), 'wrong-args'],
  [M('    std::cout << doble();', 'int doble(int x) { return x * 2; }\n'), 'wrong-args'],
  [M('    int x = 1;\n    int x = 2;'), 'already-defined'],
  [M('    const int x = 1;\n    x = 2;'), 'const-assign'],
  [M('    curar(5);', 'void curar(int& v) { v = v + 1; }\n'), 'ref-bind'],
  [M('    std::unique_ptr<int> a = std::make_unique<int>(3);\n    std::unique_ptr<int> b = a;'), 'deleted-copy'],
  [M('    std::vector<int> v;\n    std::cout << v;'), 'no-operator'],
  [M('    Animal a;', 'class Animal {\npublic:\n    virtual void hablar() = 0;\n};\n'), 'abstract'],
  [M('    auto x;'), 'auto-init'],
  [M('    std::string s = 5;'), 'incompatible'],
  [M('    std::vector<int> v{1, 2, 3};\n    std::cout << v.at(5);'), 'out-of-range'],
  [M('    throw std::runtime_error("sin oro");'), 'uncaught'],
  [M('    int x = std::stoi("abc");\n    std::cout << x;'), 'uncaught'],
  [M('    int a[3] = {1, 2, 3};\n    std::cout << a[5];'), 'array-index'],
  [M('    std::unique_ptr<int> a = std::make_unique<int>(3);\n    auto b = std::move(a);\n    std::cout << *a;'), 'null-pointer'],
  [M('    int a = 1, b = 0;\n    std::cout << a / b;'), 'div-zero'],
  [M('    std::vector<int> v{1, 2, 3};\n    std::cout << v[5];'), 'buffer-overflow'],
  [M('    int *p = new int(3);\n    delete p;\n    std::cout << *p;'), 'use-after-free'],
  [M('    int *p = new int(3);\n    delete p;\n    delete p;'), 'double-free'],
  [M('    int *p = new int(3);\n    std::cout << *p;'), 'leak'],
  [M('    std::cout << f(1);', 'int f(int n) { return f(n + 1) + 1; }\n'), 'stack-overflow'],
  [M('    int x = 2147483647;\n    x = x + 1;\n    std::cout << x;'), 'overflow'],
  [M('    while (true) std::cout << "spam spam spam\\n";'), 'output'],
];

describe('friendly errors with the real compiler', () => {
  for (const [code, kind] of SNIPPETS) {
    it(`${kind}: ${code.split('\n').find((l) => l.startsWith('    ') && !l.includes('return 0')) ?? code.split('\n')[0]}`, async () => {
      const r = await runC(code);
      expect(r.error, code).toBeDefined();
      expect(friendly(r.error!).kind, r.error!.message).toBe(kind);
    });
  }
  it('an endless loop is a timeout (Compiler Explorer kills it at 20 s)', async () => {
    const r = await runC(M('    while (true) {}'));
    expect(friendly(r.error!).kind).toBe('timeout');
  });
  it('every rule has Spanish text, and placeholders get filled', async () => {
    for (const r of RULES) expect(ES_ERRORS[r.kind], r.kind).toBeTruthy();
    const f = friendly((await runC(M('    std::cout << vidas;'))).error!);
    expect(f.title).toContain('vidas');
    expect(f.title).not.toMatch(/\{\w+\}/);
    const g = friendly((await runC(M('    Hh h;\n    std::cout << h.vidas;', 'struct Hh { int vida = 3; };\n'))).error!);
    expect(g.hint).toContain('vida?');
  });
  it('compile and runtime errors carry the learner line', async () => {
    expect((await runC(M('    std::cout << 1;\n    std::cout << y;'))).error!.line).toBe(9);
    expect((await runC(M('    int a[2] = {0};\n    std::cout << a[2];'))).error!.line).toBe(9);
    expect((await runC(M('    int *p = new int(3);\n    delete p;\n    std::cout << *p;'))).error!.line).toBe(10);
  });
  it('server trouble is its own friendly error, not the learner\'s fault', async () => {
    const down = new Runner((async () => new Response('busy', { status: 503 })) as typeof fetch);
    expect(friendly((await down.run({ code: M('') })).error!).kind).toBe('server');
    const off = new Runner((async () => { throw new TypeError('Failed to fetch'); }) as typeof fetch);
    expect(friendly((await off.run({ code: M('') })).error!).kind).toBe('server');
    const big = new Runner((async () => new Response('x'.repeat(2_000_001))) as typeof fetch);
    expect(friendly((await big.run({ code: M('') })).error!).kind).toBe('server');
  });
});

describe('runner', () => {
  it('checks can call the learner functions, and their output stays out', async () => {
    const r = await runC(M('    std::cout << "una vez" << std::endl;', 'int doble(int n) { return n * 2; }\n'), 'std::cout << doble(21)');
    expect(r.check).toBe('42');
    expect(r.logs.map((l) => l.text)).toEqual(['una vez']);
  });
  it('a check that names something missing is a checkError, not a learner crash', async () => {
    const r = await runC(M('    std::cout << 1 << std::endl;'), 'std::cout << doble(21)');
    expect(r.error).toBeUndefined();
    expect(r.checkError).toBeTruthy();
  });
  it('accents and output without a final newline come through; a check after it still reads', async () => {
    const r = await runC(M('    std::cout << "é ñ" << std::endl;\n    std::cout << "x";', 'int uno() { return 1; }\n'), 'std::cout << uno()');
    expect(r.logs.map((l) => l.text)).toEqual(['é ñ', 'x']);
    expect(r.check).toBe('1');
  });
  it('the check marker cannot be faked from learner output', async () => {
    const r = await runC(M('    std::cout << "KBCHECK:41" << std::endl;', 'int uno() { return 1; }\n'), 'std::cout << uno()');
    expect(r.check).toBe('1');
    expect(parseResult({ didExecute: true, stdout: [{ text: 'KBCHECK:42' }] }, true, 'abc').check).toBeUndefined();
  });
  it('main is renamed only when there is a check, and the request carries just the source and fixed flags', () => {
    expect(sourceFor('int main() {}\n')).toBe('int main() {}\n');
    expect(sourceFor('int main() {}\n', '1', 'n')).toContain('int kb_user_main()');
    const body = JSON.parse(request('int main(){}', undefined));
    expect(Object.keys(body).sort()).toEqual(['allowStoreCodeDebug', 'lang', 'options', 'source']);
    expect(body.allowStoreCodeDebug).toBe(false);
    expect(body.options.userArguments).toContain('-fsanitize=address,undefined');
  });
  it('too-long code never leaves the page', async () => {
    let called = false;
    const spy = new Runner((async () => { called = true; return new Response('{}'); }) as typeof fetch);
    const r = await spy.run({ code: 'x'.repeat(20001) });
    expect(called).toBe(false);
    expect(r.error).toBeDefined();
  });
});
