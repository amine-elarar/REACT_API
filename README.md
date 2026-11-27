# EduLearn LMS

Application web de formation construite avec React et Vite pour le Sprint 3 — Brief 2.

## Objectif du brief

L'application doit permettre aux apprenants de consulter le catalogue, de s'inscrire à une formation et de suivre ses modules dans l'ordre. Les formateurs doivent pouvoir gérer leurs cours, leurs modules, leurs ressources et suivre la progression des apprenants.

## Organisation actuelle

- `src/main.jsx` démarre l'application et place `AuthProvider` autour de ses pages.
- `src/contexts/AuthContext.jsx` garde la session, effectue la connexion et vérifie l'utilisateur avec `GET /auth/me` après le chargement de l'application.
- `src/hooks/useAuth.js` donne accès à la session depuis les composants.
- `src/pages/Login.jsx` contient le formulaire de connexion.
- `src/pages/admin/` contient les écrans d'administration existants.
- `src/pages/learner/` contient l'espace apprenant existant.

Le projet est en cours d'adaptation au Brief 2. Le routage, le catalogue, les inscriptions, le lecteur de cours et l'espace formateur seront ajoutés par étapes.

## Installation

```bash
npm install
```

Copier `.env.example` vers `.env` puis vérifier que `VITE_API_URL` correspond à l'adresse de l'API.

```bash
npm run dev
```
