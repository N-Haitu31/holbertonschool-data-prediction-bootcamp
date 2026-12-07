# Jurassic Wait – Predictive Analytics & Fullstack Deployment

## Objectif
Estimer les temps d'attente de trois attractions fictives (T-Rex Escape, Raptor River, Jurassic Safari) à partir d'archives de relevés, puis intégrer le modèle dans une application web. Cette première étape prépare l'architecture, Git et l'infrastructure.

## Prérequis
- Python 3.11 ou 3.12
- Docker et Docker Compose v2
- Git
- VS Code avec les extensions Python et Jupyter

## Structure
- `model_pipeline/` : données brutes, notebook et dépendances Python du pipeline
- `backend/` : API (à venir)
- `frontend/` : interface (à venir)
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

Le fichier `.env` n'est pas versionné. `MONGO_URI` indique l'adresse de MongoDB et `MONGO_DB` le nom de la base.

## Démarrer MongoDB
Depuis le dossier `04-jurassic-wait` :

    docker compose up -d
    docker compose ps

MongoDB n'est publié que sur `127.0.0.1:27017` et ses données sont conservées dans le volume `mongo_data`. `docker compose down` arrête les services en gardant les données, `docker compose down -v` supprime aussi le volume. Si le port 27017 est déjà utilisé par un autre conteneur MongoDB, arrêter ce conteneur avant de démarrer celui du projet.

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
Les estimations du futur modèle ne garantiront pas les temps d'attente réels : le parc et les observations sont fictifs.
