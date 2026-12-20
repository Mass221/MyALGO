export interface AlgoExample {
  id: string;
  title: string;
  category: string;
  code: string;
}

export const EXAMPLES: AlgoExample[] = [
  {
    id: 'hello',
    title: 'Bonjour MyALGO',
    category: 'Débutant',
    code: `Algorithme Bonjour
Variables
  nom : Chaîne
Début
  Ecrire("=== Bienvenue dans MyALGO ===")
  Ecrire("Comment vous appelez-vous ?")
  Lire(nom)
  Ecrire("Bonjour, ", nom, " ! Prêt à coder des algorithmes ?")
Fin
`,
  },
  {
    id: 'somme-moyenne',
    title: 'Somme et Moyenne',
    category: 'Débutant',
    code: `Algorithme SommeMoyenne
Variables
  a, b, c, somme : Réel
  moyenne : Réel
Début
  Ecrire("Entrez 3 notes :")
  Lire(a, b, c)
  somme <- a + b + c
  moyenne <- somme / 3
  Ecrire("Somme = ", somme)
  Ecrire("Moyenne = ", Arrondi(moyenne, 2))
  Si moyenne >= 10 Alors
    Ecrire("Résultat : Admis !")
  Sinon
    Ecrire("Résultat : Ajourné.")
  FinSi
Fin
`,
  },
  {
    id: 'table-mult',
    title: 'Table de multiplication',
    category: 'Boucles',
    code: `Algorithme TableMultiplication
Variables
  n, i : Entier
Début
  Ecrire("Quel nombre ?")
  Lire(n)
  Pour i De 1 A 10 Faire
    Ecrire(n, " x ", i, " = ", n * i)
  FinPour
Fin
`,
  },
  {
    id: 'pgcd',
    title: 'PGCD (Euclide)',
    category: 'Boucles',
    code: `Algorithme PGCD_Euclide
Variables
  a, b, r : Entier
Début
  Ecrire("Entrez deux entiers positifs :")
  Lire(a, b)
  TantQue b <> 0 Faire
    r <- a MOD b
    a <- b
    b <- r
  FinTantQue
  Ecrire("Le PGCD est : ", a)
Fin
`,
  },
  {
    id: 'factorielle',
    title: 'Factorielle (Récursive)',
    category: 'Fonctions',
    code: `Algorithme CalculFactorielle
Variables
  n : Entier

Fonction Fact(k : Entier) : Entier
Début
  Si k <= 1 Alors
    Retourner 1
  Sinon
    Retourner k * Fact(k - 1)
  FinSi
FinFonction

Début
  Ecrire("Entrez un entier n :")
  Lire(n)
  Si n < 0 Alors
    Ecrire("Erreur : nombre négatif !")
  Sinon
    Ecrire(n, "! = ", Fact(n))
  FinSi
Fin
`,
  },
  {
    id: 'tri-bulles',
    title: 'Tri à bulles (Tableau)',
    category: 'Tableaux',
    code: `Algorithme TriABulles
Variables
  T : Tableau[1..6] de Entier
  i, j, tmp : Entier
Début
  T[1] <- 42
  T[2] <- 15
  T[3] <- 8
  T[4] <- 23
  T[5] <- 4
  T[6] <- 16

  Ecrire("Avant : ", T)

  Pour i De 1 A 5 Faire
    Pour j De 1 A 6 - i Faire
      Si T[j] > T[j + 1] Alors
        tmp <- T[j]
        T[j] <- T[j + 1]
        T[j + 1] <- tmp
      FinSi
    FinPour
  FinPour

  Ecrire("Après : ", T)
Fin
`,
  },
  {
    id: 'enregistrement',
    title: 'Enregistrement (Étudiant)',
    category: 'Structures',
    code: `Algorithme FicheEtudiant
Types
  Etudiant = Enregistrement
    nom : Chaîne
    note : Réel
  FinEnregistrement
Variables
  e : Etudiant
Début
  Ecrire("Nom de l'étudiant :")
  Lire(e.nom)
  Ecrire("Note / 20 :")
  Lire(e.note)
  Ecrire("Fiche : ", e.nom, " -> ", e.note, "/20")
  Si e.note >= 16 Alors
    Ecrire("Mention : Très bien")
  SinonSi e.note >= 14 Alors
    Ecrire("Mention : Bien")
  SinonSi e.note >= 10 Alors
    Ecrire("Mention : Passable")
  Sinon
    Ecrire("Non validé")
  FinSi
Fin
`,
  },
];
