import { describe, expect, it } from 'vitest';
import { AlgoAbortError, AlgoError, compileAlgo, runAlgo, tokenize } from '../../src/engine';
import { EXAMPLES } from '../../src/data/examples';

async function execCollect(source: string, inputs: string[] = []) {
  const output: string[] = [];
  let inputIdx = 0;
  const result = await runAlgo(source, {
    onOutput: (text, newline) => output.push(newline ? text + '\n' : text),
    onInput: async () => inputs[inputIdx++] ?? '',
  });
  return { text: output.join('').trimEnd(), lines: output.map((l) => l.replace(/\n$/, '')), result };
}

describe('Lexer MyALGO', () => {
  it('gère les accents, la casse et les opérateurs Unicode', () => {
    const tokens = tokenize('Début x ← 10; Si x ≤ 20 ET x ≠ 5 Alors Ecrire("OK") Fin Si Fin');
    const types = tokens.map((t) => t.type);
    expect(types).toContain('DEBUT');
    expect(types).toContain('ASSIGN');
    expect(types).toContain('LTE');
    expect(types).toContain('NEQ');
    expect(types).toContain('ET');
    expect(types).toContain('FIN');
  });
});

describe('Interpréteur MyALGO', () => {
  it('exécute un Hello World et calcule une expression avec précédence', async () => {
    const { lines } = await execCollect(`
      Algorithme Test
      Variables
        x : Entier
      Début
        x <- 2 + 3 * 4
        Ecrire("Bonjour MyALGO")
        Ecrire("x = ", x)
      Fin
    `);
    expect(lines).toEqual(['Bonjour MyALGO', 'x = 14']);
  });

  it('gère Lire() asynchrone et Si / SinonSi / Sinon / FinSi', async () => {
    const code = `
      Algorithme Note
      Variables
        note : Réel
      Début
        Lire(note)
        Si note >= 16 Alors
          Ecrire("Très bien")
        SinonSi note >= 10 Alors
          Ecrire("Admis")
        Sinon
          Ecrire("Ajourné")
        FinSi
      Fin
    `;
    expect((await execCollect(code, ['18'])).text).toBe('Très bien');
    expect((await execCollect(code, ['12.5'])).text).toBe('Admis');
    expect((await execCollect(code, ['7'])).text).toBe('Ajourné');
  });

  it('gère Pour, TantQue et Répéter ... Jusqu\'à', async () => {
    const { lines } = await execCollect(`
      Algorithme Boucles
      Variables
        i, s : Entier
      Début
        s <- 0
        Pour i De 1 A 5 Faire
          s <- s + i
        FinPour
        Ecrire(s)

        i <- 1
        TantQue i <= 3 Faire
          Ecrire("T", i)
          i <- i + 1
        FinTantQue

        i <- 0
        Répéter
          i <- i + 2
        Jusqu'à i >= 6
        Ecrire(i)
      Fin
    `);
    expect(lines).toEqual(['15', 'T1', 'T2', 'T3', '6']);
  });

  it('gère les fonctions récursives (Factorielle) et le passage par référence (var)', async () => {
    const { lines } = await execCollect(`
      Algorithme Fonctions
      Variables
        a, b : Entier
      Fonction Fact(n : Entier) : Entier
      Début
        Si n <= 1 Alors
          Retourner 1
        Sinon
          Retourner n * Fact(n - 1)
        FinSi
      FinFonction

      Procédure Echanger(var x : Entier, var y : Entier)
      Variables
        tmp : Entier
      Début
        tmp <- x
        x <- y
        y <- tmp
      FinProcédure

      Début
        Ecrire(Fact(5))
        a <- 3
        b <- 9
        Echanger(a, b)
        Ecrire(a, "-", b)
      Fin
    `);
    expect(lines).toEqual(['120', '9-3']);
  });

  it('gère les tableaux 1D (tri à bulles)', async () => {
    const { text } = await execCollect(`
      Algorithme TriBulles
      Variables
        T : Tableau[1..5] de Entier
        i, j, tmp : Entier
      Début
        T[1] <- 42
        T[2] <- 7
        T[3] <- 19
        T[4] <- 3
        T[5] <- 25

        Pour i De 1 A 4 Faire
          Pour j De 1 A 5 - i Faire
            Si T[j] > T[j + 1] Alors
              tmp <- T[j]
              T[j] <- T[j + 1]
              T[j + 1] <- tmp
            FinSi
          FinPour
        FinPour

        Ecrire(T[1], ",", T[2], ",", T[3], ",", T[4], ",", T[5])
      Fin
    `);
    expect(text).toBe('3,7,19,25,42');
  });

  it('gère les tableaux 2D et les enregistrements', async () => {
    const { lines } = await execCollect(`
      Algorithme Structures
      Types
        Point = Enregistrement
          x : Entier
          y : Entier
        FinEnregistrement
      Variables
        p : Point
        M : Tableau[1..2, 1..2] de Entier
      Début
        p.x <- 4
        p.y <- 9
        M[1, 1] <- 10
        M[2, 2] <- 20
        Ecrire(p.x + p.y)
        Ecrire(M[1, 1] + M[2, 2])
      Fin
    `);
    expect(lines).toEqual(['13', '30']);
  });

  it('signale les erreurs en français et supporte AbortSignal', async () => {
    await expect(
      execCollect(`
        Algorithme DivZero
        Variables x : Entier
        Début
          x <- 10 / 0
        Fin
      `)
    ).rejects.toThrow(AlgoError);

    const controller = new AbortController();
    controller.abort();
    await expect(
      runAlgo('Algorithme Stop\nDébut\nEcrire(1)\nFin', { signal: controller.signal })
    ).rejects.toThrow(AlgoAbortError);
  });

  it('supporte les fonctions natives françaises et le mode Selon', async () => {
    const { lines } = await execCollect(`
      Algorithme Natives
      Variables
        choix : Entier
      Début
        Ecrire(Racine(16))
        Ecrire(Majuscule("algo"))
        Ecrire(Longueur("MyALGO"))
        choix <- 2
        Selon choix Faire
          Cas 1:
            Ecrire("Un")
          Cas 2, 3:
            Ecrire("Deux ou Trois")
          Sinon:
            Ecrire("Autre")
        FinSelon
      Fin
    `);
    expect(lines).toEqual(['4', 'ALGO', '6', 'Deux ou Trois']);
  });

  it('compile tous les exemples intégrés sans erreur de syntaxe', () => {
    expect(EXAMPLES.length).toBeGreaterThanOrEqual(15);
    for (const ex of EXAMPLES) {
      expect(() => compileAlgo(ex.code), `Erreur dans l'exemple '${ex.title}'`).not.toThrow();
    }
  });
});
