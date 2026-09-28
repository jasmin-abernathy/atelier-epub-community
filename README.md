# Atelier EPUB Community

**Atelier EPUB** est un atelier local-first pour créer, importer, éditer et exporter des livres numériques sans confier par défaut le manuscrit à un service distant.

Ce dépôt public contient le **cœur communautaire** du projet. Les modules commerciaux et leur implémentation ne sont pas distribués ici.

## Ce que contient cette édition

- interface React / TypeScript / Vite ;
- édition de livres basée sur TipTap ;
- stockage local IndexedDB via Dexie ;
- import local de texte, Markdown, HTML et PDF avec couche texte ;
- exports et outils d'édition issus du socle libre ;
- fonctionnement local-first et PWA.

## Ce qui n'est pas dans ce dépôt

Certaines fonctionnalités d'Atelier EPUB sont proposées séparément dans l'édition hébergée ou commerciale. Leur code n'est pas présent dans ce dépôt. Le frontend communautaire ne contient qu'un contrat d'intégration neutre permettant à une distribution autorisée de brancher ces capacités.

En particulier, les algorithmes avancés de reconstruction de PDF et l'infrastructure de paiement/licence ne sont pas publiés ici.

## Développement

Prérequis : Node.js 24+.

```bash
cd frontend
npm ci
npm run dev
```

Pour forcer le stockage local :

```bash
VITE_STORAGE_MODE=dexie npm run dev
```

## Architecture

Voir [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

## Origine et licence

Atelier EPUB dérive de Bibliogon et conserve sa licence MIT ainsi que les notices applicables. Les modules commerciaux séparés ne sont pas couverts par ce dépôt.
