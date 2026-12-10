# Jurassic Wait – Predictive Analytics & Fullstack Deployment

## Objectif
Estimer les temps d'attente de trois attractions fictives (T-Rex Escape, Raptor River, Jurassic Safari) à partir d'archives de relevés, puis intégrer le modèle dans une application web. Le projet comprend un pipeline de données et de modèle (notebook), une API FastAPI qui sert les prédictions, puis une interface et un déploiement Docker.

## Prérequis
- Python 3.11 ou 3.12
- Node.js 20.19 ou plus récent (ou 22.12+) et npm, pour le frontend
- Docker et Docker Compose v2
- Git
- VS Code avec les extensions Python et Jupyter

## Structure
- `model_pipeline/` : données brutes, notebook et dépendances Python du pipeline
- `backend/` : API FastAPI de prédiction, qui charge le modèle exporté (`assets/jurassic_model.joblib`), expose `GET /health` et `POST /predict` et journalise les prédictions
- `frontend/` : interface web React, Vite et Tailwind CSS, qui interroge l'API
- `docker-compose.yml` : services Docker (MongoDB pour l'instant)
- `.env.example` : variables d'environnement attendues, sans valeur secrète

## Installation du pipeline Python

### 1. Récupérer le dépôt

    git clone https://github.com/N-Haitu31/holbertonschool-data-prediction-bootcamp.git
    cd holbertonschool-data-prediction-bootcamp/04-jurassic-wait/model_pipeline

### 2. Disposer de Python 3.12
Vérifier la version avec `python3.12 --version`. Sur Ubuntu 22.04, Python 3.10 est la version par défaut : Python 3.12 s'installe avec le dépôt deadsnakes.

    sudo add-apt-repository ppa:deadsnakes/ppa
    sudo apt update
    sudo apt install python3.12 python3.12-venv

Sur d'autres systèmes, installer Python 3.12 depuis python.org, ou avec `uv` (voir la documentation d'installation de uv) qui peut créer l'environnement sans Python 3.12 préinstallé.

### 3. Créer l'environnement virtuel et installer les dépendances

    python3.12 -m venv .venv
    source .venv/bin/activate        # Windows PowerShell : .venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    python -m pip check

Alternative avec `uv`, qui doit être installé au préalable :

    uv venv --python 3.12 --seed .venv
    source .venv/bin/activate
    python -m pip install -r requirements.txt
    python -m pip check

## Configuration
Depuis le dossier `04-jurassic-wait`, copier le modèle de configuration :

    cp .env.example .env

Le fichier `.env` n'est pas versionné. `MONGO_URI` indique l'adresse de MongoDB, `MONGO_DB` le nom de la base et `CORS_ORIGINS` les adresses du frontend autorisées à appeler l'API. Le frontend a son propre fichier de configuration (voir « Lancer le frontend »).

## Démarrer MongoDB
Depuis le dossier `04-jurassic-wait` :

    docker compose up -d
    docker compose ps

MongoDB n'est publié que sur `127.0.0.1:27017` et ses données sont conservées dans le volume `mongo_data`. `docker compose down` arrête les services en gardant les données, `docker compose down -v` supprime aussi le volume. Si le port 27017 est déjà utilisé par un autre conteneur MongoDB, arrêter ce conteneur avant de démarrer celui du projet.

## Lancer l'API

L'API charge au démarrage le modèle exporté par le notebook (`backend/assets/jurassic_model.joblib`). Elle ne réentraîne rien. Chaque prédiction réussie est journalisée dans MongoDB : démarrer la base avant d'appeler `POST /predict` (voir « Démarrer MongoDB »).

**Contrainte de version :** le fichier `.joblib` a été produit avec scikit-learn 1.9.1 et exige cette même version à la lecture ; elle est donc épinglée dans `backend/requirements.txt`.

### 1. Créer l'environnement virtuel dans `backend/`

```bash
cd 04-jurassic-wait/backend        # depuis la racine du dépôt cloné
python3.12 -m venv .venv
source .venv/bin/activate
python -m pip install --upgrade pip
```

### 2. Installer les dépendances

```bash
python -m pip install -r requirements.txt
python -m pip check
```

### 3. Démarrer le serveur depuis `backend/`

```bash
python -m uvicorn main:app --reload
```

### 4. Ouvrir la documentation et tester

La documentation interactive est disponible sur http://127.0.0.1:8000/docs. Depuis un autre terminal :

```bash
curl -s http://127.0.0.1:8000/health
curl -s -X POST http://127.0.0.1:8000/predict \
  -H "Content-Type: application/json" \
  -d '{"day_of_week":"Saturday","hour":14,"weather":"Sunny","is_school_holiday":1}'
```

Le contrat d'entrée de `POST /predict` n'accepte que quatre champs : `day_of_week` (`Monday` à `Sunday`), `hour` (entier de 9 à 20), `weather` (`Sunny`, `Cloudy`, `Rainy` ou `Storm`) et `is_school_holiday` (0 ou 1). Toute requête hors contrat reçoit une réponse HTTP 422. La réponse contient trois estimations en minutes (une par attraction), le nom et la version du modèle ; ce sont des estimations, pas des temps d'attente garantis. Si le modèle ne peut pas être chargé, `GET /health` et `POST /predict` répondent 503.

## Journal des prédictions

Chaque appel à `POST /predict` qui réussit crée **un document** dans la collection `jurassic_park.prediction_logs`, distincte des archives `historical_waits` :

| Champ | Contenu |
|---|---|
| `input` | les quatre conditions reçues |
| `predictions` | les trois estimations, identiques à la réponse HTTP |
| `model_name`, `model_version` | le modèle utilisé |
| `timestamp_utc` | date de la prédiction, au format Date BSON en UTC |

Aucune identité, adresse IP, géolocalisation ni en-tête de requête n'est enregistré. Une requête rejetée en 422 n'est pas journalisée.

### Configuration

L'API lit `MONGO_URI` et `MONGO_DB` dans l'environnement, ou dans le fichier `04-jurassic-wait/.env` en local. Une variable déjà définie dans l'environnement est prioritaire. En local, l'adresse est `mongodb://localhost:27017` ; sur le réseau Docker Compose, ce sera `mongodb://mongo:27017` (le nom du service).

### En cas de panne de MongoDB

Si l'écriture du journal échoue (base arrêtée ou injoignable, `MONGO_URI` absente), `POST /predict` répond **503** avec un message invitant à réessayer, et ne renvoie aucune prédiction. L'attente est limitée à environ 2 secondes. Le détail technique reste dans les logs du serveur ; la réponse n'expose ni l'adresse de connexion ni les identifiants. `GET /health` indique uniquement la disponibilité du modèle : il peut répondre `ok` alors que MongoDB est arrêté.

### Consulter le journal

Avec MongoDB Compass (connexion `mongodb://localhost:27017`), ou depuis `04-jurassic-wait` :

```bash
docker compose exec mongo mongosh jurassic_park --eval "db.prediction_logs.find().sort({timestamp_utc: -1}).limit(3)"
```

### Ce que le journal permet, et ne permet pas

- **Traçabilité** : retrouver ce qui a été prédit, quand, pour quelles conditions et avec quelle version du modèle ; suivre le volume de demandes et les conditions les plus consultées.
- **Pas de mesure de précision** : le journal contient des estimations, pas les temps d'attente réellement observés ensuite. Il ne permet donc pas de calculer une MAE de production.

## Lancer le frontend

L'interface permet à un visiteur de choisir un jour, une heure (de 9 h à 20 h), la météo et les vacances scolaires, puis de comparer les temps d'attente estimés des trois attractions. Elle appelle uniquement l'API : elle n'accède pas à MongoDB et ne calcule aucune prédiction.

### 1. Démarrer la base et l'API

Dans un premier terminal, depuis `04-jurassic-wait` :

```bash
docker compose up -d
```

Dans un deuxième terminal, depuis `04-jurassic-wait/backend`, avec l'environnement virtuel activé :

```bash
python -m uvicorn main:app --reload
```

### 2. Installer et démarrer le frontend

Dans un troisième terminal, depuis `04-jurassic-wait/frontend` :

```bash
cp .env.example .env
npm ci
npm run dev
```

Ouvrir http://localhost:5173. Choisir les conditions, puis cliquer sur « Estimer les temps d'attente ».

### Configuration

| Variable | Fichier | Rôle |
|---|---|---|
| `VITE_API_URL` | `frontend/.env` | adresse de l'API vue par le navigateur (`http://localhost:8000` en local) |
| `CORS_ORIGINS` | `04-jurassic-wait/.env` | adresses du frontend acceptées par l'API, séparées par des virgules |

Les variables `VITE_*` sont intégrées au code envoyé au navigateur : elles sont publiques et ne doivent contenir aucun secret. `VITE_API_URL` ne peut pas être un nom de service Docker, que le navigateur ne connaît pas. Après une modification d'un fichier `.env`, redémarrer le serveur concerné.

Par défaut, l'API autorise `http://localhost:5173`, `http://127.0.0.1:5173` et `http://localhost:4173`, jamais toutes les origines.

### Comportement de l'interface

| Situation | Affichage |
|---|---|
| Avant la première demande | invitation à choisir les conditions |
| Demande en cours | « Calcul des estimations… », formulaire et bouton désactivés |
| Succès | une carte par attraction, durée arrondie en minutes |
| Requête refusée (422) | message invitant à vérifier le formulaire, bouton « Réessayer » |
| API ou base indisponible, ou pas de réponse après 8 secondes | message « Le service est momentanément indisponible », bouton « Réessayer » |

Les anciennes estimations sont effacées à chaque nouvelle demande.

### Build de production

```bash
npm run build
npm run preview
```

La version construite est servie sur http://localhost:4173.

## Lancer les tests

Depuis `backend/`, avec l'environnement virtuel activé :

```bash
python -m pytest -v
```

Les tests HTTP (`pytest` et `TestClient`) utilisent le vrai fichier `.joblib` et couvrent `/health`, une requête valide, plusieurs entrées invalides, la journalisation et l'indisponibilité de MongoDB. La base y est simulée : MongoDB n'a pas besoin d'être démarré et rien n'est écrit dans le vrai journal. Un avertissement de dépréciation lié à `httpx` peut s'afficher ; il n'a pas d'effet sur les résultats.

## Ouvrir le notebook
Ouvrir `model_pipeline/notebook_pipeline.ipynb` dans VS Code, sélectionner le noyau Python de `model_pipeline/.venv`, puis exécuter les cellules : les versions installées s'affichent et la connexion à MongoDB est testée.

## Workflow Git
- `main` : production, code livré et stable.
- `preprod` : recette, validation avant la production.
- `develop` : intégration des fonctionnalités terminées.
- `feature/*` : une branche par fonctionnalité, créée depuis `develop` et fusionnée dans `develop` par Pull Request.

## Données
Les trois CSV de `model_pipeline/data/raw/` et `model_pipeline/data/dictionnaire_donnees.md` sont fournis et ne doivent pas être modifiés. Le parc et les observations sont entièrement fictifs.

## Limites
Les estimations du modèle ne garantissent pas les temps d'attente réels : le parc et les observations sont fictifs.
