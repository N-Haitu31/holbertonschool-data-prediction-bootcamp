# Zombie Survival – Machine Learning & Classification

## Objectif
Construire un premier modèle de classification qui prédit l'étiquette `survived` (0 = mort, 1 = survivant) à partir de l'âge, de la vitesse, de l'arme et des rations, puis comparer une régression logistique et un arbre de décision à une stratégie de référence.

## Prérequis
- Python 3.10 à 3.13
- VS Code avec les extensions Python et Jupyter

## Installation
Depuis le dossier `03-zombie-ml` :

    python3 -m venv .venv
    source .venv/bin/activate        # Windows PowerShell : .venv\Scripts\Activate.ps1
    python -m pip install -r requirements.txt
    python -m pip check

## Lancement
Ouvrir `notebooks/03_machine_learning.ipynb` dans VS Code, choisir le noyau `.venv`, puis exécuter Restart & Run All. Pour utiliser JupyterLab : `jupyter lab`.

## Données
`data/zombie_survival.csv` contient 1 000 observations fictives (voir `data/dictionnaire_donnees.md`). Le fichier ne doit jamais être modifié.

## Limites du modèle
Les données et le scénario sont entièrement fictifs. Une prédiction de classe n'est pas une probabilité réelle de survie. Un bon score ici ne prouve pas que le modèle fonctionnerait dans la réalité, et une association (arme, vitesse) ne prouve pas une cause. Ce projet sert à découvrir le Machine Learning et ses limites, pas à décider du sort de vraies personnes.

## Versions utilisées
Python, pandas, scikit-learn, Matplotlib et Seaborn : voir la section « 0. Préparation du Bunker » du notebook.
