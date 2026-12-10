import math
from datetime import timedelta

import joblib
import pandas as pd
import pytest
from fastapi.testclient import TestClient
from pymongo.errors import ServerSelectionTimeoutError

# On importe l'application et les constantes depuis main.py (pytest.ini ajoute backend/ au chemin)
from main import ATTRACTIONS, MODEL_PATH, app

# Requête valide de référence ; chaque test en dérive ses variantes
REQUETE_VALIDE = {
    "day_of_week": "Saturday",
    "hour": 14,
    "weather": "Sunny",
    "is_school_holiday": 1,
}


class FausseCollection:
    """Remplace prediction_logs : garde les documents en mémoire."""

    def __init__(self):
        self.documents = []

    # Même nom de méthode que PyMongo : l'API ne voit pas la différence
    def insert_one(self, document):
        # dict(...) fait une copie, pour garder le document tel qu'il a été écrit
        self.documents.append(dict(document))


class CollectionEnPanne:
    """Simule MongoDB indisponible ; le message contient un faux secret pour tester la non-fuite."""

    def insert_one(self, document):
        # Même type d'erreur que PyMongo lorsque le serveur est injoignable
        raise ServerSelectionTimeoutError("mongodb://gardien:motdepasse@mongo:27017 injoignable")


# scope="module" : une seule application démarrée pour tous les tests du fichier
@pytest.fixture(scope="module")
def client():
    # Le "with" déclenche le lifespan : le vrai modèle .joblib est chargé comme en production
    with TestClient(app) as c:
        yield c


# autouse=True : cette fixture s'applique automatiquement à chaque test
@pytest.fixture(autouse=True)
def journal(client, monkeypatch):
    # Chaque test travaille sur un faux journal vide, sans toucher à la vraie base
    fausse = FausseCollection()
    # monkeypatch remplace la collection pour la durée du test, puis restaure l'original
    monkeypatch.setattr(client.app.state, "logs_collection", fausse)
    return fausse


# --- /health ---------------------------------------------------------------

def test_health_ok(client):
    reponse = client.get("/health")
    # On relit le vrai fichier pour comparer à la version réellement enregistrée
    artefact = joblib.load(MODEL_PATH)
    assert reponse.status_code == 200
    assert reponse.json() == {"status": "ok", "model_version": artefact["model_version"]}


def test_health_modele_indisponible(client, monkeypatch):
    # On simule un modèle non chargé
    monkeypatch.setattr(client.app.state, "artefact", None)
    reponse = client.get("/health")
    assert reponse.status_code == 503
    assert reponse.json()["detail"] == "Modèle indisponible"
    # Pas de faux "ok" quand le modèle manque
    assert "status" not in reponse.json()


# --- /predict : cas nominal ------------------------------------------------

def test_predict_valide_utilise_le_vrai_artefact(client):
    reponse = client.post("/predict", json=REQUETE_VALIDE)
    assert reponse.status_code == 200
    corps = reponse.json()

    # Format de la réponse : exactement ces trois clés, avec le nom et la version du fichier
    artefact = joblib.load(MODEL_PATH)
    assert set(corps) == {"predictions", "model_name", "model_version"}
    assert corps["model_name"] == artefact["model_name"]
    assert corps["model_version"] == artefact["model_version"]

    # Une estimation par attraction, dans l'ordre attendu
    assert [p["attraction_id"] for p in corps["predictions"]] == ATTRACTIONS
    # Valeurs attendues : on interroge directement le vrai pipeline, sans passer par l'API
    attendu = artefact["pipeline"].predict(
        pd.DataFrame([{"attraction_id": a, **REQUETE_VALIDE} for a in ATTRACTIONS])[
            artefact["feature_columns"]
        ]
    )
    for prediction, valeur in zip(corps["predictions"], attendu):
        assert set(prediction) == {"attraction_id", "predicted_wait_time"}
        assert isinstance(prediction["predicted_wait_time"], float)
        assert math.isfinite(prediction["predicted_wait_time"])  # ni NaN ni infini
        assert prediction["predicted_wait_time"] >= 0  # une durée n'est jamais négative
        # approx : on compare des décimaux avec une petite tolérance
        assert prediction["predicted_wait_time"] == pytest.approx(max(float(valeur), 0.0))


# --- /predict : validation de l'entrée (422) -------------------------------

# parametrize : le même test est exécuté une fois par modification de la liste
@pytest.mark.parametrize(
    "modification",
    [
        {"hour": 99},  # au-dessus de 20
        {"hour": 8},  # en dessous de 9
        {"hour": "14"},  # texte au lieu d'un entier (strict=True)
        {"weather": "Fog"},  # météo hors liste
        {"day_of_week": "Funday"},  # jour inexistant
        {"is_school_holiday": 2},  # ni 0 ni 1
        {"attraction_id": "t_rex_escape"},  # champ supplémentaire (extra="forbid")
    ],
)
def test_predict_entree_invalide_renvoie_422(client, modification):
    # {**a, **b} : copie la requête valide en remplaçant les champs modifiés
    reponse = client.post("/predict", json={**REQUETE_VALIDE, **modification})
    assert reponse.status_code == 422


def test_predict_champ_manquant_renvoie_422(client):
    # Requête valide à laquelle on retire le champ "weather"
    incomplete = {k: v for k, v in REQUETE_VALIDE.items() if k != "weather"}
    assert client.post("/predict", json=incomplete).status_code == 422


def test_requete_invalide_n_appelle_pas_le_modele(client, monkeypatch):
    def interdit(*args, **kwargs):
        raise AssertionError("Le modèle ne doit pas être appelé")

    # Si l'API appelait predict malgré une requête invalide, ce test échouerait
    monkeypatch.setattr(client.app.state.artefact["pipeline"], "predict", interdit)
    reponse = client.post("/predict", json={**REQUETE_VALIDE, "hour": 99})
    assert reponse.status_code == 422


def test_predict_modele_indisponible(client, monkeypatch):
    monkeypatch.setattr(client.app.state, "artefact", None)
    assert client.post("/predict", json=REQUETE_VALIDE).status_code == 503


# --- Journalisation MongoDB ------------------------------------------------

def test_predict_valide_journalise_un_document(client, journal):
    reponse = client.post("/predict", json=REQUETE_VALIDE)
    corps = reponse.json()

    # Exactement un document pour une requête réussie (pas un par attraction)
    assert len(journal.documents) == 1
    document = journal.documents[0]
    # Contenu exact : conditions reçues, mêmes estimations que la réponse, modèle, date
    assert set(document) == {"input", "predictions", "model_name", "model_version", "timestamp_utc"}
    assert document["input"] == REQUETE_VALIDE
    assert document["predictions"] == corps["predictions"]
    assert document["model_name"] == corps["model_name"]
    assert document["model_version"] == corps["model_version"]
    # Date avec fuseau, en UTC (devient une Date BSON dans MongoDB)
    assert document["timestamp_utc"].tzinfo is not None
    assert document["timestamp_utc"].utcoffset() == timedelta(0)  # décalage nul = UTC


def test_deux_predictions_creent_deux_documents(client, journal):
    client.post("/predict", json=REQUETE_VALIDE)
    client.post("/predict", json={**REQUETE_VALIDE, "weather": "Rainy"})
    assert len(journal.documents) == 2
    # Le second document correspond bien à la seconde requête
    assert journal.documents[1]["input"]["weather"] == "Rainy"


def test_requete_invalide_n_est_pas_journalisee(client, journal):
    assert client.post("/predict", json={**REQUETE_VALIDE, "hour": 99}).status_code == 422
    # Rien n'a été écrit : le journal reste vide
    assert journal.documents == []


def test_mongodb_indisponible_renvoie_503_sans_fuite(client, monkeypatch):
    # On remplace la collection par celle qui simule une panne
    monkeypatch.setattr(client.app.state, "logs_collection", CollectionEnPanne())
    reponse = client.post("/predict", json=REQUETE_VALIDE)

    assert reponse.status_code == 503
    assert "Journalisation indisponible" in reponse.json()["detail"]
    # Pas de faux succès, pas de secret ni de chaîne de connexion dans la réponse
    assert "predictions" not in reponse.json()
    assert "motdepasse" not in reponse.text
    assert "mongodb://" not in reponse.text


def test_mongodb_non_configure_renvoie_503(client, monkeypatch):
    # Cas où MONGO_URI n'était pas définie : la collection vaut None
    monkeypatch.setattr(client.app.state, "logs_collection", None)
    reponse = client.post("/predict", json=REQUETE_VALIDE)
    assert reponse.status_code == 503
    assert "predictions" not in reponse.json()

# --- CORS ------------------------------------------------------------------

def entetes_preflight(origine):
    # Requête que le navigateur envoie avant un POST JSON venant d'une autre origine
    return {
        "Origin": origine,
        "Access-Control-Request-Method": "POST",
        "Access-Control-Request-Headers": "content-type",
    }

def test_cors_autorise_l_origine_du_frontend(client):
    reponse = client.options("/predict", headers=entetes_preflight("http://localhost:5173"))
    assert reponse.status_code == 200
    assert reponse.headers["access-control-allow-origin"] == "http://localhost:5173"


def test_cors_refuse_une_origine_inconnue(client):
    reponse = client.options("/predict", headers=entetes_preflight("http://site-inconnu.example"))
    assert "access-control-allow-origin" not in reponse.headers
