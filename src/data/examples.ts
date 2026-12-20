export interface AlgoExample {
  id: string;
  title: string;
  category: string;
  code: string;
}

export const EXAMPLES: AlgoExample[] = [
  // --- Débutant ---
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
  a, b, c, somme, moyenne : Réel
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
    id: 'echange',
    title: 'Échange de 2 variables',
    category: 'Débutant',
    code: `Algorithme EchangeVariables
Variables
  a, b, tmp : Entier
Début
  Ecrire("Entrez a et b :")
  Lire(a, b)
  Ecrire("Avant : a = ", a, ", b = ", b)
  tmp <- a
  a <- b
  b <- tmp
  Ecrire("Après : a = ", a, ", b = ", b)
Fin
`,
  },
  {
    id: 'pair-impair',
    title: 'Pair ou Impair',
    category: 'Débutant',
    code: `Algorithme PairOuImpair
Variables
  n : Entier
Début
  Ecrire("Entrez un entier :")
  Lire(n)
  Si n MOD 2 = 0 Alors
    Ecrire(n, " est PAIR.")
  Sinon
    Ecrire(n, " est IMPAIR.")
  FinSi
Fin
`,
  },

  // --- Conditions ---
  {
    id: 'max-3',
    title: 'Maximum de 3 nombres',
    category: 'Conditions',
    code: `Algorithme MaxTroisNombres
Variables
  a, b, c, maxVal : Réel
Début
  Ecrire("Entrez 3 nombres :")
  Lire(a, b, c)
  maxVal <- a
  Si b > maxVal Alors
    maxVal <- b
  FinSi
  Si c > maxVal Alors
    maxVal <- c
  FinSi
  Ecrire("Le plus grand est : ", maxVal)
Fin
`,
  },
  {
    id: 'calculatrice',
    title: 'Calculatrice (Selon)',
    category: 'Conditions',
    code: `Algorithme Calculatrice
Variables
  a, b : Réel
  op : Chaîne
Début
  Ecrire("Premier nombre :")
  Lire(a)
  Ecrire("Opérateur (+, -, *, /) :")
  Lire(op)
  Ecrire("Deuxième nombre :")
  Lire(b)
  Selon op Faire
    Cas "+":
      Ecrire(a, " + ", b, " = ", a + b)
    Cas "-":
      Ecrire(a, " - ", b, " = ", a - b)
    Cas "*":
      Ecrire(a, " * ", b, " = ", a * b)
    Cas "/":
      Si b = 0 Alors
        Ecrire("Erreur : division par zéro !")
      Sinon
        Ecrire(a, " / ", b, " = ", Arrondi(a / b, 4))
      FinSi
    Sinon:
      Ecrire("Opérateur inconnu : ", op)
  FinSelon
Fin
`,
  },
  {
    id: 'equation-2nd',
    title: 'Équation 2nd degré',
    category: 'Conditions',
    code: `Algorithme EquationSecondDegre
Variables
  a, b, c, delta, x1, x2 : Réel
Début
  Ecrire("Résolution de ax^2 + bx + c = 0")
  Ecrire("Entrez a, b, c :")
  Lire(a, b, c)
  Si a = 0 Alors
    Ecrire("Ce n'est pas une équation du 2nd degré.")
  Sinon
    delta <- b * b - 4 * a * c
    Ecrire("Delta = ", delta)
    Si delta < 0 Alors
      Ecrire("Aucune solution réelle.")
    SinonSi delta = 0 Alors
      x1 <- -b / (2 * a)
      Ecrire("Une solution double : x = ", Arrondi(x1, 3))
    Sinon
      x1 <- (-b - Racine(delta)) / (2 * a)
      x2 <- (-b + Racine(delta)) / (2 * a)
      Ecrire("Deux solutions : x1 = ", Arrondi(x1, 3), ", x2 = ", Arrondi(x2, 3))
    FinSi
  FinSi
Fin
`,
  },

  // --- Boucles ---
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
    id: 'somme-n',
    title: 'Somme de 1 à N',
    category: 'Boucles',
    code: `Algorithme SommePremiersEntiers
Variables
  n, i, s : Entier
Début
  Ecrire("Entrez N :")
  Lire(n)
  s <- 0
  Pour i De 1 A n Faire
    s <- s + i
  FinPour
  Ecrire("La somme de 1 à ", n, " vaut : ", s)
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
    id: 'nombre-premier',
    title: 'Nombre premier',
    category: 'Boucles',
    code: `Algorithme NombrePremier
Variables
  n, i : Entier
  estPremier : Booléen
Début
  Ecrire("Entrez un entier >= 2 :")
  Lire(n)
  estPremier <- n >= 2
  i <- 2
  TantQue i * i <= n ET estPremier Faire
    Si n MOD i = 0 Alors
      estPremier <- Faux
    FinSi
    i <- i + 1
  FinTantQue
  Si estPremier Alors
    Ecrire(n, " est un nombre PREMIER.")
  Sinon
    Ecrire(n, " n'est PAS premier.")
  FinSi
Fin
`,
  },
  {
    id: 'devinette',
    title: 'Jeu de devinette',
    category: 'Boucles',
    code: `Algorithme JeuDevinette
Variables
  secret, essai, coups : Entier
Début
  secret <- Alea(1, 100)
  coups <- 0
  Ecrire("Devinez le nombre secret entre 1 et 100 !")
  Répéter
    Ecrire("Votre proposition :")
    Lire(essai)
    coups <- coups + 1
    Si essai < secret Alors
      Ecrire("C'est PLUS grand !")
    SinonSi essai > secret Alors
      Ecrire("C'est PLUS petit !")
    FinSi
  Jusqu'à essai = secret
  Ecrire("Bravo ! Trouvé en ", coups, " coup(s).")
Fin
`,
  },

  // --- Fonctions ---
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
    id: 'fibonacci',
    title: 'Suite de Fibonacci',
    category: 'Fonctions',
    code: `Algorithme Fibonacci
Variables
  n, i, a, b, suiv : Entier
Début
  Ecrire("Combien de termes afficher ?")
  Lire(n)
  a <- 0
  b <- 1
  Pour i De 1 A n Faire
    Ecrire("F(", i - 1, ") = ", a)
    suiv <- a + b
    a <- b
    b <- suiv
  FinPour
Fin
`,
  },

  // --- Tableaux ---
  {
    id: 'stats-tableau',
    title: 'Min, Max & Moyenne (Tableau)',
    category: 'Tableaux',
    code: `Algorithme StatsTableau
Variables
  T : Tableau[1..5] de Réel
  i : Entier
  somme, minVal, maxVal : Réel
Début
  T[1] <- 12.5
  T[2] <- 8
  T[3] <- 17
  T[4] <- 14.5
  T[5] <- 10

  minVal <- T[1]
  maxVal <- T[1]
  somme <- 0

  Pour i De 1 A 5 Faire
    somme <- somme + T[i]
    Si T[i] < minVal Alors
      minVal <- T[i]
    FinSi
    Si T[i] > maxVal Alors
      maxVal <- T[i]
    FinSi
  FinPour

  Ecrire("Tableau : ", T)
  Ecrire("Min = ", minVal)
  Ecrire("Max = ", maxVal)
  Ecrire("Moyenne = ", Arrondi(somme / 5, 2))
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

  // --- Structures ---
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
