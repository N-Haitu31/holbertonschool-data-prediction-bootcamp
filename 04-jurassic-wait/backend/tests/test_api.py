import math

import joblib
import pandas as pd
import pytest
from fastapi.testclient import TestClient

# On teste l'application réelle, pas une copie (pytest.ini ajoute backend/ au chemin d'import)
from main import ATTRACTIONS, MODEL_PATH, app

# Requête de référence ; chaque test d'erreur n'en modifie qu'un champ
REQUETE_VALIDE = {
    "day_of_week": "Saturday",
    "hour": 14,
    "weather": "Sunny",
    "is_school_holiday": 1,
}


# Une fixture prépare ce dont les tests ont besoin ; scope=module : créée une seule fois
@pytest.fixture(scope="module")
def client():
    # Le with est indispensable : il exécute le lifespan, donc charge le modèle
    with TestClient(app) as c:
        yield c


# Cas nominal de /health : statut ok et version de l'artefact réel
def test_health_ok(client):
    reponse = client.get("/health")
    artefact = joblib.load(MODEL_PATH)
    assert reponse.status_code == 200
    assert reponse.json() == {"status": "ok", "model_version": artefact["model_version"]}


# monkeypatch modifie temporairement un objet et le restaure à la fin du test
def test_health_modele_indisponible(client, monkeypatch):
    # Simule un modèle non chargé
    monkeypatch.setattr(client.app.state, "artefact", None)
    reponse = client.get("/health")
    assert reponse.status_code == 503
    assert reponse.json()["detail"] == "Modèle indisponible"
    # Jamais de faux « ok » quand le modèle manque
    assert "status" not in reponse.json()


# Compare la réponse de l'API au calcul direct du vrai pipeline
def test_predict_valide_utilise_le_vrai_artefact(client):
    reponse = client.post("/predict", json=REQUETE_VALIDE)
    assert reponse.status_code == 200
    corps = reponse.json()

    artefact = joblib.load(MODEL_PATH)
    assert set(corps) == {"predictions", "model_name", "model_version"}
    assert corps["model_name"] == artefact["model_name"]
    assert corps["model_version"] == artefact["model_version"]

    # Les trois attractions, identifiées
    assert [p["attraction_id"] for p in corps["predictions"]] == ATTRACTIONS
    # Valeurs attendues : le même calcul, fait directement dans le test
    attendu = artefact["pipeline"].predict(
        pd.DataFrame([{"attraction_id": a, **REQUETE_VALIDE} for a in ATTRACTIONS])[
            artefact["feature_columns"]
        ]
    )
    for prediction, valeur in zip(corps["predictions"], attendu):
        assert set(prediction) == {"attraction_id", "predicted_wait_time"}
        assert isinstance(prediction["predicted_wait_time"], float)
        assert math.isfinite(prediction["predicted_wait_time"])
        assert prediction["predicted_wait_time"] >= 0
        # approx : comparaison de décimaux avec une petite tolérance
        assert prediction["predicted_wait_time"] == pytest.approx(max(float(valeur), 0.0))


# Le même test est rejoué pour chaque modification de la liste
@pytest.mark.parametrize(
    "modification",
    [
        {"hour": 99},
        {"hour": 8},
        # Texte au lieu d'un entier : refusé grâce à strict=True
        {"hour": "14"},
        {"weather": "Fog"},
        {"day_of_week": "Funday"},
        {"is_school_holiday": 2},
        # Champ supplémentaire : refusé grâce à extra=forbid
        {"attraction_id": "t_rex_escape"},
    ],
)
def test_predict_entree_invalide_renvoie_422(client, modification):
    reponse = client.post("/predict", json={**REQUETE_VALIDE, **modification})
    assert reponse.status_code == 422


# Un champ obligatoire absent doit être refusé
def test_predict_champ_manquant_renvoie_422(client):
    incomplete = {k: v for k, v in REQUETE_VALIDE.items() if k != "weather"}
    assert client.post("/predict", json=incomplete).status_code == 422


# Preuve que la validation arrête la requête avant le modèle
def test_requete_invalide_n_appelle_pas_le_modele(client, monkeypatch):
    # Si predict est appelé, le test échoue
    def interdit(*args, **kwargs):
        raise AssertionError("Le modèle ne doit pas être appelé")

    monkeypatch.setattr(client.app.state.artefact["pipeline"], "predict", interdit)
    reponse = client.post("/predict", json={**REQUETE_VALIDE, "hour": 99})
    assert reponse.status_code == 422


# Sans modèle, /predict répond 503
def test_predict_modele_indisponible(client, monkeypatch):
    monkeypatch.setattr(client.app.state, "artefact", None)
    assert client.post("/predict", json=REQUETE_VALIDE).status_code == 503
