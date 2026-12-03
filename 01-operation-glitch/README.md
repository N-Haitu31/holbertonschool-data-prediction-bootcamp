# Operation Glitch - Data Cleaning & ETL

Projet de nettoyage de données pour **Retro-Glitch Corp**, une entreprise de distribution de jeux vidéo rétro. Le but est de construire un pipeline ETL : charger un export CSV de catalogue contenant des erreurs (doublons, valeurs manquantes, titres incohérents, dates mélangées, prix impossibles), le nettoyer avec pandas dans un notebook Jupyter, puis charger les données propres dans MongoDB.

> Le dataset est synthétique : les dates et les prix sont fictifs.

## Prérequis

- Python **3.10 à 3.13**
- [VS Code](https://code.visualstudio.com/) avec les extensions **Python** et **Jupyter**
- Git
- Docker avec Compose et MongoDB Compass (nécessaires uniquement pour l'étape MongoDB)

## Installation

### 0. Récupérer le dépôt

```bash
git clone https://github.com/N-Haitu31/holbertonschool-data-prediction-bootcamp.git

cd holbertonschool-data-prediction-bootcamp/01-operation-glitch
```

Les commandes suivantes se lancent depuis ce dossier.

### 1. Créer l'environnement virtuel

```bash
python3 -m venv .venv
```

Sous Windows : `python -m venv .venv`

### 2. Activer l'environnement virtuel

macOS / Linux :

```bash
source .venv/bin/activate
```

Windows (PowerShell ou cmd) :

```bash
.venv\Scripts\activate
```

Quand l'environnement est actif, `(.venv)` apparaît au début de l'invite de commande.

### 3. Installer les dépendances

```bash
pip install -r requirements.txt
```

## Ouvrir le notebook

1. Ouvrir le dossier du projet dans VS Code (`code .`).
2. Ouvrir le fichier `notebooks/01_data_cleaning.ipynb`.
3. En haut à droite, cliquer sur **Sélectionner le noyau**, puis choisir **Environnements Python** et sélectionner l'environnement `.venv`.
4. Vérifier le noyau en exécutant dans une cellule :

```python
import sys
print(sys.executable)
```

Le chemin affiché doit contenir `.venv`.

## Structure du projet

```
01-operation-glitch/
├── data/
│   ├── retro_games_corrupted.csv   # source fournie, à ne pas modifier
│   └── clean_games.csv             # généré par le notebook
├── notebooks/
│   └── 01_data_cleaning.ipynb
├── assets/captures/
├── docker-compose.yml
├── requirements.txt
└── README.md
```

## Chargement dans MongoDB

1. Démarrer MongoDB (Docker doit être lancé) :

   ```bash
   docker compose up -d
   docker compose ps
   ```

2. Installer les dépendances (dans `.venv` activé) : `pip install -r requirements.txt`.
3. Exécuter la section « 8. Chargement MongoDB » du notebook : la base `retro_games` et la collection `clean_games` sont créées au premier chargement. Relancer la cellule d'insertion ne crée pas de doublons.
4. Pour visualiser les données, ouvrir MongoDB Compass et se connecter à `mongodb://localhost:27017`.

Pour arrêter MongoDB, lancer `docker compose down` : le conteneur est supprimé, mais les données sont conservées dans le volume `mongodb_data`.
