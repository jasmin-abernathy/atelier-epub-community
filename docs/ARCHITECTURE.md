# Architecture — Atelier EPUB Community

## Local-first

Le manuscrit et les données d'édition peuvent rester dans le navigateur. Le stockage principal de l'édition Community repose sur IndexedDB via Dexie.

```text
Navigateur
├── React / TipTap
├── imports locaux
├── IndexedDB / Dexie
└── exports
```

Le backend historique n'est pas inclus dans ce dépôt Community : il n'est pas nécessaire pour les fonctions locales présentées ici.

## Frontière avec les fonctions commerciales

Le dépôt public ne contient pas l'implémentation des capacités premium. Il conserve seulement une interface minimale afin que l'interface puisse signaler qu'une capacité existe sans livrer son algorithme.

```text
Atelier EPUB Community (public)
        │
        ├── édition locale
        ├── import PDF basique
        ├── stockage local
        └── contrat PremiumProvider
                     │
                     └── implémentation commerciale (privée)
```

Une fonction premium ne doit jamais être protégée uniquement par un `if (premium)` autour d'un algorithme déjà livré au navigateur. L'implémentation différenciante doit rester hors de ce dépôt et hors du bundle Community.

## PDF

L'édition Community fournit un import PDF volontairement simple : extraction locale de la couche texte et création d'un chapitre éditable. Les heuristiques avancées de reconstruction éditoriale ne sont pas présentes.

## Synchronisation

Le dépôt public est conçu comme un cœur publiable. Le développement commercial peut importer ou synchroniser ce cœur, mais le flux inverse ne doit jamais pousser les modules privés vers ce dépôt.
