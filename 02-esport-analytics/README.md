# E-Sport Analytics

Analyse de données de l'e-sport professionnel avec pandas, Matplotlib et Seaborn : popularité et performance des classes, lien entre salaire et performance, relations entre indicateurs de performance. Les résultats sont présentés dans un notebook, puis dans un rapport exécutif destiné à la direction.

## 1. Installation

**Prérequis** : Python 3.10 à 3.13, VS Code avec les extensions Python et Jupyter.

```bash
git clone https://github.com/N-Haitu31/holbertonschool-data-prediction-bootcamp.git
cd holbertonschool-data-prediction-bootcamp/02-esport-analytics
```

Créer et activer l'environnement virtuel `.venv` :

- **macOS / Linux (ou WSL)**
  ```bash
  python3 -m venv .venv
  source .venv/bin/activate
  ```
- **Windows (PowerShell)**
  ```powershell
  py -m venv .venv
  .venv\Scripts\Activate.ps1
  ```
- **Windows (cmd)**
  ```bat
  py -m venv .venv
  .venv\Scripts\activate.bat
  ```

Installer les dépendances et vérifier leur cohérence :

```bash
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
python -m pip check
```

`pip check` doit afficher `No broken requirements found.`

## 2. Lancer le notebook

1. Ouvrir le dossier `02-esport-analytics` dans VS Code.
2. Ouvrir `notebooks/02_esport_analysis.ipynb`.
3. Cliquer sur **Sélectionner le noyau**, puis **Environnements Python**, et choisir l'interpréteur de `.venv`.
4. Exécuter **Redémarrer** puis **Exécuter tout** pour reproduire l'analyse de bout en bout.

## 3. Contenu des données (`data/`)

| Fichier | Contenu |
|---|---|
| `esport_players.csv` | 50 joueurs (une ligne par joueur) |
| `esport_matches.csv` | 800 performances individuelles observées |
| `dictionnaire_donnees.md` | Signification des champs et limites des observations |

- Chaque ligne de `esport_matches.csv` décrit la performance **d'un joueur dans un match**. Il y a donc 800 performances individuelles, et **non 800 matchs**. Un même joueur peut apparaître plusieurs fois.
- Les deux fichiers sont reliés par la clé **`player_id`**.
- **Limites** : la période du salaire (`salary_usd`) n'est pas précisée (mensuelle ou annuelle), et les données ne contiennent ni assists ni dates. Les analyses ne tirent donc aucune conclusion sur un salaire mensuel, une évolution dans le temps ou la performance d'une équipe.

Les fichiers sources ne sont jamais modifiés.

## 4. Versions

| Composant | Plage dans `requirements.txt` | Version testée |
|---|---|---|
| Python | 3.10 à 3.13 | 3.10.12 |
| pandas | `>=2.0,<3` | 2.3.3 |
| Matplotlib | `>=3.8,<4` | 3.10.9 |
| Seaborn | `>=0.13,<0.14` | 0.13.2 |
| JupyterLab | `>=4,<5` | 4.6.6 |
| ipykernel | non borné | 7.3.0 |
