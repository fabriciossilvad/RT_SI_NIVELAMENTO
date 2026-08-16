from datetime import datetime, timezone
from uuid import UUID

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app


@pytest.fixture(autouse=True)
def reset_db() -> None:
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    yield
    Base.metadata.drop_all(bind=engine)


@pytest.fixture()
def client() -> TestClient:
    return TestClient(app)


def boletim_payload(numero: str = "BO-2026-089123") -> dict:
    return {
        "numeroBO": numero,
        "dataHoraOcorrencia": "2026-08-14T22:30:00Z",
        "diaSemana": "SEXTA",
        "tipoCrime": "ROUBO",
        "descricao": "Assalto a pedestre em via pública.",
        "localizacao": {
            "latitude": -16.686891,
            "longitude": -49.264794,
            "endereco": "Av. Goiás, Centro",
        },
    }


def test_registrar_boletim(client: TestClient) -> None:
    response = client.post("/boletins", json=boletim_payload())

    assert response.status_code == 201
    body = response.json()
    UUID(body["id"])
    assert body["numeroBO"] == "BO-2026-089123"
    assert body["statusProcessamento"] == "INDEXADO_EM_TEMPO_REAL"


def test_registrar_boletim_duplicate_returns_400(client: TestClient) -> None:
    client.post("/boletins", json=boletim_payload())
    response = client.post("/boletins", json=boletim_payload())

    assert response.status_code == 400
    assert response.json()["erro"] == "VALIDATION_ERROR"


def test_consultar_manchas_criminais(client: TestClient) -> None:
    client.post("/boletins", json=boletim_payload())
    client.post(
        "/boletins",
        json={
            **boletim_payload("BO-2026-089124"),
            "localizacao": {
                "latitude": -16.686891,
                "longitude": -49.264794,
                "endereco": "Av. Goiás, Centro",
            },
        },
    )

    response = client.get("/manchas-criminais", params={"dataInicio": "2026-08-01", "dataFim": "2026-08-31", "tipoCrime": "ROUBO", "diaSemana": "SEXTA", "periodo": "NOITE"})

    assert response.status_code == 200
    body = response.json()
    assert body["totalPontosAnalisados"] == 2
    assert body["diaSemanaAnalisado"] == "SEXTA"
    assert body["periodoAnalisado"] == "NOITE"
    assert len(body["pontosCalor"]) == 1
    assert body["pontosCalor"][0]["totalOcorrencias"] == 2


def test_otimizar_rota(client: TestClient) -> None:
    client.post("/boletins", json=boletim_payload())

    response = client.post(
        "/rotas/otimizar",
        json={
            "idViatura": "VP-102",
            "localizacaoAtualViatura": {"latitude": -16.687, "longitude": -49.265, "endereco": "Base Central"},
            "raioAtuacaoKm": 5,
        },
    )

    assert response.status_code == 200
    body = response.json()
    UUID(body["idRota"])
    assert body["idViatura"] == "VP-102"
    assert body["distanciaTotalKm"] >= 0
    assert isinstance(body["pontosDePatrulhamento"], list)


def test_healthcheck(client: TestClient) -> None:
    response = client.get("/health")

    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


def test_command_center_contract(client: TestClient) -> None:
    client.post("/boletins", json=boletim_payload())
    response = client.get("/command-center")
    assert response.status_code == 200
    body = response.json()
    assert set(body) == {"incidents", "units", "heatPoints"}
    assert any(incident["id"] == "BO-2026-089123" for incident in body["incidents"])
    assert len(body["units"]) == 22
    assert sum(unit["status"] == "patrulhamento" for unit in body["units"]) == 12
    assert any(point["position"] == [-16.6869, -49.2648] for point in body["heatPoints"])


def test_command_center_seeds_initial_incidents(client: TestClient) -> None:
    response = client.get("/command-center")
    assert response.status_code == 200
    body = response.json()
    assert len(body["incidents"]) == 82
    assert len(body["heatPoints"]) >= 32
    ids = {incident["id"] for incident in body["incidents"]}
    assert {"BO-2026-0912", "BO-2026-0924", "BO-2026-0931", "BO-2026-0943"} <= ids
    assert {"BO-2026-0944", "BO-2026-0993"} <= ids
    assert {point["days"][0] for point in body["heatPoints"]} == {
        "Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom",
    }


def test_create_incident_and_update_unit(client: TestClient) -> None:
    incident = {
        "id": "BO-2026-1000", "type": "Roubo a Comércio", "severity": "alta",
        "position": [-16.68, -49.26], "address": "Av. Goiás, 10",
        "description": "Teste", "timestamp": "14:32",
    }
    created = client.post("/incidents", json=incident)
    assert created.status_code == 201
    assert created.json() == {**incident, "status": "aberto"}

    updated = client.patch("/units/VP-103/status", json={"status": "deslocamento"})
    assert updated.status_code == 200
    assert updated.json()["status"] == "deslocamento"


def test_update_unit_position(client: TestClient) -> None:
    client.get("/command-center")

    updated = client.patch(
        "/units/VP-103/position",
        json={"position": [-16.68419, -49.25709]},
    )

    assert updated.status_code == 200
    assert updated.json()["position"] == [-16.68419, -49.25709]
    snapshot = client.get("/command-center").json()
    unit = next(item for item in snapshot["units"] if item["id"] == "VP-103")
    assert unit["position"] == [-16.68419, -49.25709]


def test_start_heatmap_patrol_persists_route(client: TestClient) -> None:
    client.get("/command-center")
    route = [
        [-16.6702, -49.2489],
        [-16.6842, -49.2571],
        [-16.6763, -49.2658],
        [-16.6702, -49.2489],
    ]

    response = client.patch("/units/VP-103/patrol", json={"route": route})

    assert response.status_code == 200
    assert response.json()["status"] == "patrulhamento"
    assert response.json()["route"] == route
    snapshot = client.get("/command-center").json()
    unit = next(item for item in snapshot["units"] if item["id"] == "VP-103")
    assert unit["route"] == route

    stopped = client.patch("/units/VP-103/status", json={"status": "disponivel"})
    assert stopped.status_code == 200
    assert stopped.json()["status"] == "disponivel"
    assert stopped.json()["route"] == []


def test_dispatch_uses_latest_unit_position(client: TestClient) -> None:
    client.get("/command-center")
    incident = next(
        item for item in client.get("/command-center").json()["incidents"]
        if item["id"] == "BO-2026-0914"
    )
    client.patch("/units/VP-116/position", json={"position": incident["position"]})

    dispatched = client.post("/incidents/BO-2026-0914/dispatch")

    assert dispatched.status_code == 200
    assert dispatched.json()["units"][0]["id"] == "VP-116"


def test_backend_dispatches_units_by_severity(client: TestClient) -> None:
    client.get("/command-center")

    high = client.post("/incidents/BO-2026-0912/dispatch")
    assert high.status_code == 200
    assert len(high.json()["units"]) == 2
    assert all(unit["status"] == "deslocamento" for unit in high.json()["units"])

    repeated = client.post("/incidents/BO-2026-0912/dispatch")
    assert [unit["id"] for unit in repeated.json()["units"]] == [
        unit["id"] for unit in high.json()["units"]
    ]

    low = client.post("/incidents/BO-2026-0914/dispatch")
    assert low.status_code == 200
    assert len(low.json()["units"]) == 1


def test_heatmap_includes_open_bos_and_filters_by_status(client: TestClient) -> None:
    snapshot = client.get("/command-center")
    assert snapshot.status_code == 200
    statuses = {incident["status"] for incident in snapshot.json()["incidents"]}
    assert statuses == {"aberto", "fechado"}

    params = {"dataInicio": "2026-08-01", "dataFim": "2026-08-31"}
    all_bos = client.get("/manchas-criminais", params=params).json()
    open_bos = client.get(
        "/manchas-criminais", params={**params, "statusBo": "aberto"}
    ).json()
    closed_bos = client.get(
        "/manchas-criminais", params={**params, "statusBo": "fechado"}
    ).json()

    assert open_bos["totalPontosAnalisados"] > 0
    assert closed_bos["totalPontosAnalisados"] > 0
    assert all_bos["totalPontosAnalisados"] == (
        open_bos["totalPontosAnalisados"] + closed_bos["totalPontosAnalisados"]
    )
