# ClinicFlow — Plateforme SaaS Multi-Cliniques

**Moins d'attente, moins de paperasse, une meilleure organisation des consultations.**

Conçu pour les cabinets médicaux indépendants, cliniques privées de petite et moyenne taille, cabinets dentaires et cabinets spécialisés (Sénégal & Afrique).

## Architecture technique

- **Frontend** : React.js (Vite + TypeScript) · Tailwind CSS v4 · Recharts · Lucide Icons · React Router
- **Backend** : Laravel 13 API (PHP 8.2+) · Laravel Sanctum (auth token) · Spatie Laravel Permission (RBAC)
- **Base de données** : MySQL 8.0 (`database/schema/clinicflow_mysql.sql` + migrations Laravel idempotentes) — SQLite prêt par défaut pour les tests locaux immédiats
- **File d'attente & notifications** : Redis + Laravel Queue (`SendNotificationJob`) — canaux SMS, WhatsApp, Email & In-App
- **Stockage sécurisé** : Disque privé `local` (`storage/app/private/medical-documents/{org_id}/{patient_id}`)
- **Déploiement** : `docker-compose.yml` inclus (MySQL 8 + Redis + Laravel API + Worker Queue + React Frontend)

## Modèle multi-tenant (3 niveaux)

1. **Plateforme ClinicFlow** (Super Admin — aucun accès libre aux dossiers médicaux)
2. **Organisation** (ex : *Groupe Médical Excellence* — porte l'abonnement FCFA et les dossiers patients centralisés avec accès contrôlé)
3. **Établissements / Sites** (ex : *Clinique de Dakar*, *Clinique de Thiès*, *Clinique de Mbour* — plannings, rendez-vous, tickets et statistiques propres à chaque site)

## Identité visuelle

- Palette : **Bleu nuit** (`#060D1E`, `#0B152B`, `#101E3A`), **Blanc**, **Turquoise** (`#14B8A6`, `#2DD4BF`)
- **Mode sombre activé par défaut**, avec bascule vers le **mode clair** disponible dans la barre supérieure.

## Comptes de démonstration (mot de passe : `password`)

| Rôle | Email | Espace |
|------|-------|--------|
| Super Admin SaaS | `superadmin@clinicflow.sn` | `/super` |
| Admin Organisation | `admin@excellence.sn` | `/app` (Dakar, Thiès, Mbour) |
| Médecin (Dr Diop) | `diop@excellence.sn` | `/app` |
| Secrétaire | `secretaire@excellence.sn` | `/app` |
| Patient (Mamadou) | `mamadou.ndiaye@patient.sn` | `/portal/clinique-dakar` |

## Démarrage rapide (local)

### 1. Backend Laravel API
```bash
cd backend
php artisan migrate:fresh --seed
php artisan serve --port=8000
```

### 2. Frontend React + Vite
```bash
cd frontend
npm run dev
```

### 3. Docker Compose (MySQL 8 + Redis + Queue Worker)
```bash
docker-compose up --build
```
