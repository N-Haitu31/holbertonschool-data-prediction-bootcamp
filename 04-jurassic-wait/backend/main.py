import logging
import math
import os
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Literal

import joblib
import pandas as pd
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field
from pymongo import MongoClient
from pymongo.errors import PyMongoError
from fastapi.middleware.cors import CORSMiddleware

# Charge ../.env s'il existe (usage local) ; sans effet si la variable est déjà définie (Docker)
load_dotenv(Path(__file__).parent.parent / ".env")

# Chemin calculé depuis ce fichier : il ne dépend pas du dossier de lancement
MODEL_PATH = Path(__file__).parent / "assets" / "jurassic_model.joblib"
# Les trois attractions estimées à chaque requête, dans cet ordre
ATTRACTIONS = ["t_rex_escape", "raptor_river", "jurassic_safari"]
# Clés que doit contenir le fichier Joblib (ensemble pour comparer facilement)
CLES_ARTEFACT = {"pipeline", "feature_columns", "model_name", "model_version"}
# Base et collection du journal, distincte de historical_waits
NOM_BASE = os.getenv("MONGO_DB", "jurassic_park")
NOM_COLLECTION_LOGS = "prediction_logs"

# Origines du frontend autorisées à appeler l'API (jamais "*") ; configurable par CORS_ORIGINS
ORIGINES_CORS = [
    origine.strip()
    for origine in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origine.strip()
]

# Les erreurs détaillées vont dans les logs, jamais dans la réponse au client
logger = logging.getLogger("jurassic_wait")


# Lifespan : le code avant yield s'exécute au démarrage, celui après à l'arrêt
@asynccontextmanager
async def lifespan(app: FastAPI):
    # app.state est partagé par toutes les routes ; None = pas (encore) disponible
    app.state.artefact = None
    app.state.logs_collection = None
    client_mongo = None

    # Chargement du modèle : une erreur ne doit pas empêcher le démarrage
    try:
        artefact = joblib.load(MODEL_PATH)
        if not CLES_ARTEFACT.issubset(artefact):
            raise ValueError("Artefact incomplet")
        app.state.artefact = artefact
        logger.info("Modèle chargé : %s %s", artefact["model_name"], artefact["model_version"])
    except Exception:
        logger.exception("Impossible de charger le modèle")

    # Connexion MongoDB : l'URI vient de l'environnement, jamais du code.
    # MongoClient ne se connecte qu'à la première opération ; le délai court permet un 503 rapide.
    try:
        mongo_uri = os.getenv("MONGO_URI")
        if not mongo_uri:
            raise ValueError("MONGO_URI n'est pas définie")
        client_mongo = MongoClient(mongo_uri, serverSelectionTimeoutMS=2000)
        app.state.logs_collection = client_mongo[NOM_BASE][NOM_COLLECTION_LOGS]
    except Exception:
        logger.exception("Configuration MongoDB invalide : la journalisation sera indisponible")

    # L'application tourne à partir d'ici
    yield

    # À l'arrêt : on ferme proprement les connexions
    if client_mongo is not None:
        client_mongo.close()


# Titre et description apparaissent dans la documentation /docs
# lifespan branche la fonction de démarrage qui charge le modèle une seule fois.
app = FastAPI(
    title="Jurassic Wait API",
    description="Estimation du temps d'attente des trois attractions du parc.",
    lifespan=lifespan,
)

# Le navigateur n'accepte les réponses de l'API que pour ces origines
app.add_middleware(
    CORSMiddleware,
    allow_origins=ORIGINES_CORS,
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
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


def journaliser(request: Request, document: dict) -> None:
    # Écrit un document dans prediction_logs ; en cas d'échec, 503 (pas de faux succès)
    message_client = (
        "Journalisation indisponible : la prédiction n'a pas pu être enregistrée, "
        "veuillez réessayer plus tard"
    )
    collection = request.app.state.logs_collection
    if collection is None:
        logger.error("Journalisation impossible : collection MongoDB non configurée")
        raise HTTPException(status_code=503, detail=message_client)
    try:
        collection.insert_one(document)
    except PyMongoError:
        # Détail technique dans les logs serveur uniquement ; le client reçoit un message générique
        logger.exception("Échec de l'écriture dans %s", NOM_COLLECTION_LOGS)
        raise HTTPException(status_code=503, detail=message_client)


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

    reponse = {
        "predictions": predictions,
        "model_name": artefact["model_name"],
        "model_version": artefact["model_version"],
    }

    # Un document par requête réussie : conditions reçues, mêmes estimations que la réponse HTTP,
    # modèle et date UTC (datetime avec fuseau => type Date BSON). Aucune donnée sur le visiteur.
    journaliser(request, {
        "input": conditions.model_dump(),
        **reponse,
        "timestamp_utc": datetime.now(timezone.utc),
    })

    return reponse
