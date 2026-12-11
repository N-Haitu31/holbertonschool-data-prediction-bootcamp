# Jurassic Wait – Predictive Analytics & Fullstack Deployment

## Objectif
Estimer les temps d'attente de trois attractions fictives (T-Rex Escape, Raptor River, Jurassic Safari) à partir d'archives de relevés, puis intégrer le modèle dans une application web. Le projet comprend un pipeline de données et de modèle (notebook), une API FastAPI qui sert et journalise les prédictions, une interface React, et une plateforme Docker Compose qui réunit le tout.

## Prérequis
- Docker et Docker Compose v2 : **seuls prérequis pour lancer l'application complète** (voir « Lancer toute la plateforme »)
- Git
- Python 3.11 ou 3.12 : pour le notebook et le développement de l'API
- Node.js 20.19 ou plus récent (ou 22.12+) et npm : pour le développement du frontend
- VS Code avec les extensions Python et Jupyter : pour le notebook

## Structure
- `model_pipeline/` : données brutes, notebook et dépendances Python du pipeline
- `backend/` : API FastAPI de prédiction, qui charge le modèle exporté (`assets/jurassic_model.joblib`), expose `GET /health` et `POST /predict` et journalise les prédictions ; contient son `Dockerfile`
- `frontend/` : interface web React, Vite et Tailwind CSS ; contient son `Dockerfile` (build de production servi par Nginx) et `nginx.conf` (proxy `/api` vers le backend)
- `docker-compose.yml` : les trois services `frontend`, `backend` et `mongo`
- `.env.example` : variables d'environnement attendues, sans valeur secrète
- `../.github/workflows/ci.yml` (à la racine du dépôt) : intégration continue

## Architecture

```text
Navigateur ──► Nginx (frontend, localhost:8080) ──/api──► FastAPI (backend, interne) ──► MongoDB (mongo, volume mongo_data)
```

Le navigateur n'appelle jamais une adresse interne de Docker : il appelle `/api/...` sur le port 8080, et Nginx transmet au service `backend`. Le backend n'est pas publié sur le poste ; MongoDB n'est publié que sur `127.0.0.1:27017`, pour le notebook et le dépannage.

## Lancer toute la plateforme (Docker Compose)

Trois services : `frontend` (React construit pour la production et servi par Nginx), `backend` (FastAPI et pipeline Joblib) et `mongo` (MongoDB). Aucune installation de Python, de Node.js ou de MongoDB n'est nécessaire sur la machine hôte.

### Préparation initiale sur une installation neuve

```bash
git clone https://github.com/N-Haitu31/holbertonschool-data-prediction-bootcamp.git
cd holbertonschool-data-prediction-bootcamp/04-jurassic-wait
cp .env.example .env
```

- **Le modèle** : `backend/assets/jurassic_model.joblib` est versionné dans Git, donc présent après le clone. Le démarrage de la stack ne lance ni l'ETL ni l'entraînement. Pour le régénérer, exécuter la section 3 du notebook `model_pipeline/notebook_pipeline.ipynb` (voir « Installation du pipeline Python »).
- **Les archives `historical_waits`** : elles servent uniquement au notebook (ETL et entraînement), pas à l'API. Pour les (re)charger : `docker compose up -d mongo`, puis exécuter les sections 0 à 2 du notebook, qui se connecte à MongoDB sur `localhost:27017`.

### Démarrer

```bash
docker compose up --build -d --wait
docker compose ps
```

Les trois services passent à l'état `healthy` : `mongo` répond à un ping, `backend` répond sur `/health` (modèle chargé), `frontend` sert la page. Chaque service ne démarre qu'une fois celui dont il dépend prêt. L'application est disponible sur **http://localhost:8080**.

### Arrêter

| Commande | Effet |
|---|---|
| `docker compose stop` ou `docker compose down` | arrête les services, **données conservées** (volume `mongo_data`) |
| `docker compose logs backend` | journaux d'un service (`frontend`, `backend` ou `mongo`) |
| ⚠️ `docker compose down -v` | supprime aussi le volume : **efface toutes les données MongoDB** (archives et journal) |

### Dépannage

| Symptôme | Cause probable | Solution |
|---|---|---|
| `port is already allocated` sur 8080 ou 27017 | un autre conteneur ou programme utilise ce port | arrêter ce conteneur (`docker ps`, puis `docker stop <nom>`), ou changer le côté gauche du port dans `docker-compose.yml` |
| le frontend redémarre en boucle (`host not found in upstream "backend"`) | conteneur resté à moitié créé après une erreur de port | `docker compose up -d --force-recreate frontend` |
| « Le service est momentanément indisponible » dans l'interface | API ou MongoDB arrêtés | `docker compose ps`, puis relancer le service concerné |

## Recette technique de bout en bout

Recette effectuée avec `docker compose up --build -d --wait`, application sur http://localhost:8080. Les nombres de documents sont ceux de `jurassic_park.prediction_logs`, lus avec :

```bash
docker compose exec mongo mongosh --quiet --eval 'db.getSiblingDB("jurassic_park").prediction_logs.countDocuments({})'
```

| # | Scénario | Commande ou action | Résultat constaté |
|---|---|---|---|
| 1 | Stack saine | `docker compose ps` | `mongo`, `backend` et `frontend` sont `healthy` ; seuls `127.0.0.1:8080` et `127.0.0.1:27017` sont publiés |
| 2 | Accès via Nginx | `curl http://localhost:8080/api/health` | `{"status":"ok","model_version":"1.0.0"}` |
| 3 | Les trois attractions | ouvrir http://localhost:8080 | T-Rex Escape, Raptor River et Jurassic Safari s'affichent |
| 4 | Demande valide | samedi, 14 h, ensoleillé, sans vacances | HTTP 200, trois estimations (86, 78 et 59 min) identiques à la réponse de `POST /api/predict` une fois arrondies ; une demande valide ajoute un seul document au journal (par exemple 24 → 25) |
| 5 | Saisie invalide | `POST /api/predict` avec `"hour": 99` | HTTP 422 ; journal 25 → 25, aucun document créé |
| 6 | Panne de MongoDB | `docker compose stop mongo`, puis une demande valide | HTTP 503 avec un message clair, message d'erreur et bouton « Réessayer » dans l'interface ; `backend` et `frontend` restent `healthy` |
| 7 | Reprise | `docker compose start mongo`, puis une demande valide | HTTP 200 sans redémarrer l'API ; journal 25 → 26 |
| 8 | Persistance | `docker compose down` puis `docker compose up -d --wait` (sans `-v`) | 26 280 documents dans `historical_waits` et 26 dans `prediction_logs`, comme avant l'arrêt |

Pour rejouer la recette :

```bash
# 4. demande valide, puis recomptage
curl -s -X POST http://localhost:8080/api/predict -H "Content-Type: application/json" \
  -d '{"day_of_week":"Saturday","hour":14,"weather":"Sunny","is_school_holiday":0}'

# 5. saisie invalide : code attendu 422
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8080/api/predict \
  -H "Content-Type: application/json" \
  -d '{"day_of_week":"Saturday","hour":99,"weather":"Sunny","is_school_holiday":0}'

# 6 et 7. panne puis reprise : codes attendus 503, puis 200
docker compose stop mongo
curl -s -o /dev/null -w "%{http_code}\n" -X POST http://localhost:8080/api/predict \
  -H "Content-Type: application/json" \
  -d '{"day_of_week":"Saturday","hour":14,"weather":"Sunny","is_school_holiday":0}'
docker compose start mongo
docker compose up -d --wait

# 8. persistance : comparer ces nombres avant et après down / up
docker compose exec mongo mongosh --quiet --eval 'const d=db.getSiblingDB("jurassic_park"); printjson({historical_waits: d.historical_waits.countDocuments({}), prediction_logs: d.prediction_logs.countDocuments({})})'
```

Chaque demande valide crée exactement un document, contenant les quatre conditions (`input`), les trois estimations avec leurs `attraction_id`, `model_name`, `model_version` et `timestamp_utc` (date BSON en UTC), identiques à la réponse HTTP.

## Installation du pipeline Python

### 1. Récupérer le dépôt

```bash
git clone https://github.com/N-Haitu31/holbertonschool-data-prediction-bootcamp.git
cd holbertonschool-data-prediction-bootcamp/04-jurassic-wait/model_pipeline
```

### 2. Disposer de Python 3.12
Vérifier la version avec `python3.12 --version`. Sur Ubuntu 22.04, Python 3.10 est la version par défaut : Python 3.12 s'installe avec le dépôt deadsnakes.

```bash
sudo add-apt-repository ppa:deadsnakes/ppa
sudo apt update
sudo apt install python3.12 python3.12-venv
```

Sur d'autres systèmes, installer Python 3.12 depuis python.org, ou avec `uv` (voir la documentation d'installation de uv) qui peut créer l'environnement sans Python 3.12 préinstallé.

### 3. Créer l'environnement virtuel et installer les dépendances

```bash
python3.12 -m venv .venv
source .venv/bin/activate        # Windows PowerShell : .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m pip check
```

Alternative avec `uv`, qui doit être installé au préalable :

```bash
uv venv --python 3.12 --seed .venv
source .venv/bin/activate
python -m pip install -r requirements.txt
python -m pip check
```

## Configuration
Depuis le dossier `04-jurassic-wait`, copier le modèle de configuration :

```bash
cp .env.example .env
```

Le fichier `.env` n'est pas versionné. `MONGO_URI` indique l'adresse de MongoDB, `MONGO_DB` le nom de la base et `CORS_ORIGINS` les adresses du frontend autorisées à appeler l'API en développement. Ces valeurs servent au notebook et à l'API lancés à la main : dans Docker Compose, `MONGO_URI` est fixée par `docker-compose.yml` (`mongodb://mongo:27017`) et `CORS_ORIGINS` est inutile, car Nginx sert la page et l'API depuis la même origine. Le frontend a son propre fichier de configuration (voir « Lancer le frontend en développement »).

## Démarrer MongoDB seul (développement)
Depuis le dossier `04-jurassic-wait` :

```bash
docker compose up -d mongo
docker compose ps
```

Nommer le service `mongo` évite de démarrer aussi l'API et le frontend : `docker compose up -d` sans nom lance les trois services. MongoDB n'est publié que sur `127.0.0.1:27017` et ses données sont conservées dans le volume `mongo_data`. `docker compose down` arrête les services en gardant les données, `docker compose down -v` supprime aussi le volume. Si le port 27017 est déjà utilisé par un autre conteneur MongoDB, arrêter ce conteneur avant de démarrer celui du projet.

## Lancer l'API en développement

L'API charge au démarrage le modèle exporté par le notebook (`backend/assets/jurassic_model.joblib`). Elle ne réentraîne rien. Chaque prédiction réussie est journalisée dans MongoDB : démarrer la base avant d'appeler `POST /predict` (voir « Démarrer MongoDB seul »).

**Contrainte de version :** le fichier `.joblib` a été produit avec scikit-learn 1.9.1 et exige cette même version à la lecture ; elle est donc épinglée dans `backend/requirements.txt` (et installée dans l'image Docker du backend).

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

L'API lit `MONGO_URI` et `MONGO_DB` dans l'environnement, ou dans le fichier `04-jurassic-wait/.env` en local. Une variable déjà définie dans l'environnement est prioritaire. En local, l'adresse est `mongodb://localhost:27017` ; sur le réseau Docker Compose, elle est `mongodb://mongo:27017` (le nom du service), définie dans `docker-compose.yml`.

### En cas de panne de MongoDB

Si l'écriture du journal échoue (base arrêtée ou injoignable, `MONGO_URI` absente), `POST /predict` répond **503** avec un message invitant à réessayer, et ne renvoie aucune prédiction. L'attente est limitée à environ 2 secondes. Le détail technique reste dans les logs du serveur ; la réponse n'expose ni l'adresse de connexion ni les identifiants. `GET /health` indique uniquement la disponibilité du modèle : il peut répondre `ok` alors que MongoDB est arrêté. Le service reprend dès que MongoDB est rétabli, sans redémarrage de l'API.

### Consulter le journal

Avec MongoDB Compass (connexion `mongodb://localhost:27017`), ou depuis `04-jurassic-wait` :

```bash
docker compose exec mongo mongosh jurassic_park --eval "db.prediction_logs.find().sort({timestamp_utc: -1}).limit(3)"
```

### Ce que le journal permet, et ne permet pas

- **Traçabilité** : retrouver ce qui a été prédit, quand, pour quelles conditions et avec quelle version du modèle ; suivre le volume de demandes et les conditions les plus consultées.
- **Pas de mesure de précision** : le journal contient des estimations, pas les temps d'attente réellement observés ensuite. Il ne permet donc pas de calculer une MAE de production.

## Lancer le frontend en développement

L'interface permet à un visiteur de choisir un jour, une heure (de 9 h à 20 h), la météo et les vacances scolaires, puis de comparer les temps d'attente estimés des trois attractions. Elle appelle uniquement l'API : elle n'accède pas à MongoDB et ne calcule aucune prédiction. Pour l'utiliser sans développement, lancer plutôt la plateforme complète (http://localhost:8080).

### 1. Démarrer la base et l'API

Dans un premier terminal, depuis `04-jurassic-wait` :

```bash
docker compose up -d mongo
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
| `VITE_API_URL` | `frontend/.env` | adresse de l'API vue par le navigateur (`http://localhost:8000` en développement ; `/api` dans l'image Docker, via l'argument de build du `docker-compose.yml`) |
| `CORS_ORIGINS` | `04-jurassic-wait/.env` | adresses du frontend acceptées par l'API en développement, séparées par des virgules |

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

La version construite est servie sur http://localhost:4173. Dans Docker Compose, ce build est réalisé dans l'image du frontend, puis servi par Nginx.

## Lancer les tests

Depuis `backend/`, avec l'environnement virtuel activé :

```bash
python -m pytest -v
```

Les tests HTTP (`pytest` et `TestClient`) utilisent le vrai fichier `.joblib` et couvrent `/health`, une requête valide, plusieurs entrées invalides, la journalisation, l'indisponibilité de MongoDB et les origines CORS. La base y est simulée : MongoDB n'a pas besoin d'être démarré et rien n'est écrit dans le vrai journal. Un avertissement de dépréciation lié à `httpx` peut s'afficher ; il n'a pas d'effet sur les résultats.

## Intégration continue

Le workflow `.github/workflows/ci.yml`, à la racine du dépôt (GitHub ne lit que ce dossier), se déclenche à chaque Pull Request vers `develop`, `preprod` ou `main` qui touche `04-jurassic-wait/`. Il comporte deux jobs, sans aucun secret ni service cloud :

- **Tests Python du backend** : installation de `backend/requirements.txt` et `pytest` (MongoDB est simulé) ;
- **Build du frontend** : `npm ci`, `npm run lint` et `npm run build`.

## Ouvrir le notebook
Ouvrir `model_pipeline/notebook_pipeline.ipynb` dans VS Code, sélectionner le noyau Python de `model_pipeline/.venv`, puis exécuter les cellules : les versions installées s'affichent et la connexion à MongoDB est testée (démarrer MongoDB avec `docker compose up -d mongo`).

## Workflow Git
- `main` : production, code livré et stable.
- `preprod` : recette, validation avant la production.
- `develop` : intégration des fonctionnalités terminées.
- `feature/*` : une branche par fonctionnalité, créée depuis `develop` et fusionnée dans `develop` par Pull Request. La CI vérifie les tests du backend et le build du frontend avant la fusion.

## Données
Les trois CSV de `model_pipeline/data/raw/` et `model_pipeline/data/dictionnaire_donnees.md` sont fournis et ne doivent pas être modifiés. Le parc et les observations sont entièrement fictifs.

## Limites
Les estimations du modèle ne garantissent pas les temps d'attente réels : le parc et les observations sont fictifs. Le journal enregistre les estimations, pas les temps réellement observés : aucune précision en production ne peut en être déduite.
