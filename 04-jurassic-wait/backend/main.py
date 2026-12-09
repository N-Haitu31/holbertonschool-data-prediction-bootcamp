import logging
import math
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field

# Chemin calculé depuis ce fichier : il ne dépend pas du dossier de lancement
MODEL_PATH = Path(__file__).parent / "assets" / "jurassic_model.joblib"
# Les trois attractions estimées à chaque requête, dans cet ordre
ATTRACTIONS = ["t_rex_escape", "raptor_river", "jurassic_safari"]
# Clés que doit contenir le fichier Joblib (ensemble pour comparer facilement)
CLES_ARTEFACT = {"pipeline", "feature_columns", "model_name", "model_version"}

# Les erreurs détaillées vont dans les logs, jamais dans la réponse au client
logger = logging.getLogger("jurassic_wait")


# Lifespan : le code avant yield s'exécute au démarrage, celui après à l'arrêt
@asynccontextmanager
async def lifespan(app: FastAPI):
    # app.state est partagé par toutes les routes ; None = modèle pas (encore) chargé
    app.state.artefact = None
    # Tout le chargement est protégé : une erreur ne doit pas empêcher le démarrage
    try:
        # Chargé une seule fois, puis réutilisé à chaque requête (aucun .fit ici)
        artefact = joblib.load(MODEL_PATH)
        # Refuse un fichier incomplet
        if not CLES_ARTEFACT.issubset(artefact):
            raise ValueError("Artefact incomplet")
        app.state.artefact = artefact
        logger.info("Modèle chargé : %s %s", artefact["model_name"], artefact["model_version"])
    # Si le chargement échoue, l'API démarre quand même mais reste indisponible (503)
    except Exception:
        logger.exception("Impossible de charger le modèle")
    # L'application tourne à partir d'ici
    yield


# Titre et description apparaissent dans la documentation /docs
app = FastAPI(
    title="Jurassic Wait API",
    description="Estimation du temps d'attente des trois attractions du parc.",
    lifespan=lifespan,
)


# Contrat d'entrée : FastAPI renvoie 422 avant d'appeler la fonction si la requête n'est pas conforme
class PredictionRequest(BaseModel):
    # extra=forbid refuse les champs en trop ; strict=True refuse les conversions ("14" ou 14.0 pour hour)
    model_config = ConfigDict(extra="forbid", strict=True)

    # Literal : seules ces valeurs exactes sont acceptées
    day_of_week: Literal[
        "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"
    ]
    # ge = supérieur ou égal, le = inférieur ou égal
    hour: int = Field(ge=9, le=20)
    weather: Literal["Sunny", "Cloudy", "Rainy", "Storm"]
    is_school_holiday: int = Field(ge=0, le=1)


# Contrat de sortie : une estimation pour une attraction
class AttractionPrediction(BaseModel):
    attraction_id: str
    predicted_wait_time: float


# Réponse complète de /predict
class PredictionResponse(BaseModel):
    # Pydantic réserve les noms en model_ : on désactive l'avertissement pour model_name et model_version
    model_config = ConfigDict(protected_namespaces=())

    predictions: list[AttractionPrediction]
    model_name: str
    model_version: str


class HealthResponse(BaseModel):
    model_config = ConfigDict(protected_namespaces=())

    status: str
    model_version: str


# Fonction partagée par les deux routes : renvoie l'artefact ou lève une erreur 503
def artefact_disponible(request: Request) -> dict:
    # Request donne accès à l'application, donc à app.state
    artefact = request.app.state.artefact
    if artefact is None:
        # 503 = service indisponible ; message générique, sans trace technique
        raise HTTPException(status_code=503, detail="Modèle indisponible")
    return artefact


# response_model : FastAPI vérifie la forme de la réponse et la documente
@app.get("/health", response_model=HealthResponse)
def health(request: Request):
    artefact = artefact_disponible(request)
    # On n'arrive ici que si le modèle est chargé : pas de faux « ok »
    return {"status": "ok", "model_version": artefact["model_version"]}


# conditions : le corps JSON, déjà validé par PredictionRequest
@app.post("/predict", response_model=PredictionResponse)
def predict(conditions: PredictionRequest, request: Request):
    artefact = artefact_disponible(request)

    # 3 lignes, une par attraction, avec les mêmes conditions (** recopie les 4 champs)
    lignes = [{"attraction_id": a, **conditions.model_dump()} for a in ATTRACTIONS]
    # Le pipeline choisit les colonnes par leur nom : on les remet dans l'ordre de l'entraînement
    X = pd.DataFrame(lignes)[artefact["feature_columns"]]

    # L'encodage est fait par le pipeline lui-même : l'API ne le refait pas
    try:
        valeurs = artefact["pipeline"].predict(X)
    except Exception:
        # Détail dans les logs ; le client reçoit un message générique
        logger.exception("Erreur pendant la prédiction")
        raise HTTPException(status_code=500, detail="Erreur interne de prédiction")

    # zip associe chaque attraction à sa valeur, dans le même ordre que les lignes envoyées
    predictions = []
    for attraction, valeur in zip(ATTRACTIONS, valeurs):
        # Convertit le type numpy en nombre Python, sérialisable en JSON
        valeur = float(valeur)
        # Refuse NaN et l'infini
        if not math.isfinite(valeur):
            logger.error("Prédiction non finie pour %s", attraction)
            raise HTTPException(status_code=500, detail="Erreur interne de prédiction")
        # max(..., 0.0) : jamais de durée négative
        predictions.append({"attraction_id": attraction, "predicted_wait_time": max(valeur, 0.0)})

    return {
        "predictions": predictions,
        "model_name": artefact["model_name"],
        "model_version": artefact["model_version"],
    }
