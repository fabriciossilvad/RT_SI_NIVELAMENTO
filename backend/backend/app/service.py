from collections import defaultdict
import json
from datetime import date, datetime, time, timezone
from math import atan2, cos, radians, sin, sqrt
from uuid import UUID, uuid4

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from . import models, schemas


VIATURAS_INICIAIS = [
    ("VP-101", "Sgt. Almeida / Cb. Rocha", "patrulhamento", -16.6795, -49.2555, 87, 92, "Setor Central", [[-16.6795, -49.2555], [-16.6835, -49.2521], [-16.6881, -49.2549], [-16.6907, -49.2608]]),
    ("VP-102", "Cb. Ferreira / Sd. Lima", "deslocamento", -16.7011, -49.2712, 64, 78, "Setor Oeste", [[-16.7011, -49.2712], [-16.6968, -49.2666], [-16.6921, -49.2648]]),
    ("VP-103", "Sd. Nunes / Sd. Prado", "disponivel", -16.6702, -49.2489, 100, 88, "Setor Marista", []),
    ("VP-104", "Cb. Teixeira / Sd. Alves", "patrulhamento", -16.7098, -49.2503, 73, 81, "Setor Sul", [[-16.7098, -49.2503], [-16.7052, -49.2461], [-16.7009, -49.2498], [-16.7041, -49.2555]]),
    ("VP-105", "Sgt. Barros / Cb. Dias", "disponivel", -16.6625, -49.2732, 95, 90, "Setor Campinas", []),
    ("VP-106", "Cb. Moraes / Sd. Reis", "deslocamento", -16.6889, -49.2801, 58, 69, "Setor Coimbra", [[-16.6889, -49.2801], [-16.6851, -49.2748], [-16.6822, -49.2689]]),
    ("VP-107", "Sd. Cardoso / Sd. Pinto", "patrulhamento", -16.6721, -49.2648, 82, 85, "Setor Bueno", [[-16.6721, -49.2648], [-16.6759, -49.2695], [-16.6803, -49.2662]]),
    ("VP-108", "Cb. Gomes / Sd. Vieira", "disponivel", -16.6958, -49.2412, 91, 76, "Setor Jardim Goiás", []),
    ("VP-109", "Sgt. Ribeiro / Sd. Martins", "patrulhamento", -16.6680, -49.2150, 84, 79, "Jardim Novo Mundo", [[-16.6680, -49.2150], [-16.6725, -49.2204], [-16.6771, -49.2248]]),
    ("VP-110", "Cb. Oliveira / Sd. Costa", "disponivel", -16.6258, -49.2824, 96, 74, "Vila Finsocial", []),
    ("VP-111", "Sgt. Carvalho / Cb. Mendes", "deslocamento", -16.7486, -49.3375, 67, 71, "Setor Garavelo", [[-16.7486, -49.3375], [-16.7420, -49.3291], [-16.7355, -49.3204]]),
    ("VP-112", "Cb. Araújo / Sd. Freitas", "patrulhamento", -16.6346, -49.2598, 76, 83, "Urias Magalhães", [[-16.6346, -49.2598], [-16.6403, -49.2552], [-16.6460, -49.2587]]),
    ("VP-113", "Sgt. Tavares / Sd. Xavier", "disponivel", -16.7398, -49.2058, 89, 77, "Parque Atheneu", []),
    ("VP-114", "Cb. Santana / Sd. Ramos", "patrulhamento", -16.6377, -49.2254, 72, 80, "Santa Genoveva", [[-16.6377, -49.2254], [-16.6428, -49.2301], [-16.6485, -49.2270]]),
    ("VP-115", "Sgt. Lopes / Cb. Soares", "deslocamento", -16.7047, -49.3218, 61, 68, "Jardim Europa", [[-16.7047, -49.3218], [-16.6989, -49.3144], [-16.6925, -49.3070]]),
    ("VP-116", "Cb. Pires / Sd. Correia", "disponivel", -16.7214, -49.1808, 93, 72, "Jardim das Oliveiras", []),
    ("VP-117", "Sgt. Rezende / Sd. Castro", "patrulhamento", -16.6862, -49.2643, 92, 91, "Centro", [[-16.6862, -49.2643], [-16.6828, -49.2601], [-16.6794, -49.2635], [-16.6821, -49.2680]]),
    ("VP-118", "Cb. Azevedo / Sd. Cunha", "patrulhamento", -16.6982, -49.2674, 86, 84, "Setor Oeste", [[-16.6982, -49.2674], [-16.7021, -49.2637], [-16.7060, -49.2672], [-16.7024, -49.2720]]),
    ("VP-119", "Sgt. Farias / Cb. Melo", "patrulhamento", -16.6739, -49.2531, 89, 87, "Setor Marista", [[-16.6739, -49.2531], [-16.6704, -49.2490], [-16.6730, -49.2448], [-16.6770, -49.2481]]),
    ("VP-120", "Cb. Peixoto / Sd. Luz", "patrulhamento", -16.6658, -49.2740, 81, 82, "Campinas", [[-16.6658, -49.2740], [-16.6623, -49.2782], [-16.6660, -49.2821], [-16.6701, -49.2780]]),
    ("VP-121", "Sgt. Monteiro / Sd. Vaz", "patrulhamento", -16.6960, -49.2440, 94, 89, "Jardim Goiás", [[-16.6960, -49.2440], [-16.6921, -49.2402], [-16.6962, -49.2359], [-16.7004, -49.2400]]),
    ("VP-122", "Cb. Dantas / Sd. Brito", "patrulhamento", -16.6450, -49.2310, 88, 85, "Santa Genoveva", [[-16.6450, -49.2310], [-16.6411, -49.2270], [-16.6445, -49.2228], [-16.6490, -49.2261]]),
]

BOLETINS_INICIAIS = [
    ("BO-2026-0912", "2026-08-14T22:32:00+00:00", "Roubo a Transeunte", "alta", -16.6842, -49.2571, "Av. Goiás, 1450 - Setor Central", "Vítima abordada por dois indivíduos em motocicleta. Subtração de celular."),
    ("BO-2026-0913", "2026-08-14T21:05:00+00:00", "Furto de Veículo", "media", -16.7025, -49.2688, "R. 90, 320 - Setor Oeste", "Veículo Fiat Argo prata furtado em via pública."),
    ("BO-2026-0914", "2026-08-14T20:48:00+00:00", "Perturbação do Sossego", "baixa", -16.6688, -49.2721, "Al. dos Buritis, 88 - Setor Campinas", "Som em volume elevado em estabelecimento comercial."),
    ("BO-2026-0915", "2026-08-14T19:20:00+00:00", "Lesão Corporal", "alta", -16.7071, -49.2489, "Av. T-63, 900 - Setor Sul", "Desentendimento entre clientes resultou em agressão física."),
    ("BO-2026-0916", "2026-08-14T18:57:00+00:00", "Roubo a Comércio", "alta", -16.6763, -49.2658, "R. T-30, 1200 - Setor Bueno", "Indivíduo armado rendeu funcionários e levou o caixa."),
    ("BO-2026-0917", "2026-08-14T18:31:00+00:00", "Tráfico de Entorpecentes", "baixa", -16.6901, -49.2795, "R. C-140, 45 - Setor Coimbra", "Denúncia de comercialização de drogas em ponto conhecido."),
    ("BO-2026-0918", "2026-08-10T08:15:00+00:00", "Furto em Comércio", "media", -16.6842, -49.2571, "Av. Goiás, 1510 - Setor Central", "Subtração de mercadorias durante a abertura do estabelecimento."),
    ("BO-2026-0919", "2026-08-10T14:40:00+00:00", "Roubo a Transeunte", "alta", -16.6812, -49.2549, "R. 3, 220 - Setor Central", "Pedestre abordado próximo ao ponto de ônibus."),
    ("BO-2026-0920", "2026-08-11T02:10:00+00:00", "Furto de Veículo", "media", -16.7025, -49.2688, "R. 90, 410 - Setor Oeste", "Motocicleta furtada durante a madrugada."),
    ("BO-2026-0921", "2026-08-11T19:25:00+00:00", "Vias de Fato", "baixa", -16.7071, -49.2489, "Av. T-63, 870 - Setor Sul", "Discussão entre frequentadores de um estabelecimento."),
    ("BO-2026-0922", "2026-08-12T09:05:00+00:00", "Furto em Residência", "media", -16.6702, -49.2489, "R. 1128, 75 - Setor Marista", "Residência arrombada durante ausência dos moradores."),
    ("BO-2026-0923", "2026-08-12T16:50:00+00:00", "Roubo a Comércio", "alta", -16.6763, -49.2658, "R. T-30, 1180 - Setor Bueno", "Comércio abordado por indivíduo armado."),
    ("BO-2026-0924", "2026-08-13T03:30:00+00:00", "Tráfico de Entorpecentes", "alta", -16.6901, -49.2795, "R. C-140, 60 - Setor Coimbra", "Movimentação compatível com comércio de entorpecentes."),
    ("BO-2026-0925", "2026-08-13T13:15:00+00:00", "Furto a Transeunte", "baixa", -16.6958, -49.2412, "Av. E, 340 - Jardim Goiás", "Carteira subtraída em área de grande circulação."),
    ("BO-2026-0926", "2026-08-15T01:45:00+00:00", "Roubo a Transeunte", "alta", -16.6772, -49.2585, "Praça Cívica - Setor Central", "Grupo abordou pedestres nas proximidades da praça."),
    ("BO-2026-0927", "2026-08-15T10:20:00+00:00", "Furto de Veículo", "media", -16.7025, -49.2688, "R. 90, 290 - Setor Oeste", "Veículo furtado em estacionamento aberto."),
    ("BO-2026-0928", "2026-08-15T23:10:00+00:00", "Lesão Corporal", "alta", -16.7071, -49.2489, "Av. T-63, 930 - Setor Sul", "Agressão registrada na saída de casa noturna."),
    ("BO-2026-0929", "2026-08-16T04:25:00+00:00", "Perturbação do Sossego", "baixa", -16.6688, -49.2721, "Al. dos Buritis, 102 - Campinas", "Evento com som elevado durante a madrugada."),
    ("BO-2026-0930", "2026-08-16T11:35:00+00:00", "Furto em Comércio", "media", -16.6842, -49.2571, "Av. Goiás, 1430 - Setor Central", "Produtos furtados de estabelecimento comercial."),
    ("BO-2026-0931", "2026-08-16T20:05:00+00:00", "Roubo a Comércio", "alta", -16.6763, -49.2658, "R. T-30, 1230 - Setor Bueno", "Dois suspeitos subtraíram valores do caixa."),
    ("BO-2026-0932", "2026-08-10T22:40:00+00:00", "Roubo a Transeunte", "alta", -16.6691, -49.2138, "Av. New York - Jardim Novo Mundo", "Pedestre abordado por dois suspeitos em motocicleta."),
    ("BO-2026-0933", "2026-08-11T15:20:00+00:00", "Furto em Residência", "media", -16.6239, -49.2841, "Av. Perimetral Norte - Vila Finsocial", "Imóvel arrombado durante o período da tarde."),
    ("BO-2026-0934", "2026-08-12T23:35:00+00:00", "Roubo de Veículo", "alta", -16.7502, -49.3390, "Av. Igualdade - Setor Garavelo", "Condutor rendido ao estacionar o veículo."),
    ("BO-2026-0935", "2026-08-13T07:50:00+00:00", "Furto a Comércio", "media", -16.6354, -49.2612, "Av. Goiás Norte - Urias Magalhães", "Estabelecimento encontrou sinais de arrombamento pela manhã."),
    ("BO-2026-0936", "2026-08-14T02:55:00+00:00", "Tráfico de Entorpecentes", "alta", -16.7410, -49.2071, "Av. Parque Atheneu - Parque Atheneu", "Denúncia de venda de entorpecentes em praça pública."),
    ("BO-2026-0937", "2026-08-15T18:15:00+00:00", "Roubo a Comércio", "alta", -16.6390, -49.2239, "Av. São Francisco - Santa Genoveva", "Suspeito armado subtraiu dinheiro e mercadorias."),
    ("BO-2026-0938", "2026-08-16T12:45:00+00:00", "Furto de Veículo", "media", -16.7060, -49.3232, "Av. Itália - Jardim Europa", "Automóvel furtado em frente a estabelecimento comercial."),
    ("BO-2026-0939", "2026-08-10T03:20:00+00:00", "Perturbação do Sossego", "baixa", -16.7227, -49.1821, "Av. das Oliveiras - Jardim das Oliveiras", "Festa com som elevado durante a madrugada."),
    ("BO-2026-0940", "2026-08-12T17:30:00+00:00", "Lesão Corporal", "alta", -16.6683, -49.2165, "R. Bogotá - Jardim Novo Mundo", "Agressão após discussão em via pública."),
    ("BO-2026-0941", "2026-08-13T21:10:00+00:00", "Roubo a Transeunte", "alta", -16.6267, -49.2809, "R. VF-12 - Vila Finsocial", "Vítima teve aparelho celular e documentos subtraídos."),
    ("BO-2026-0942", "2026-08-15T09:40:00+00:00", "Furto em Residência", "media", -16.7385, -49.2042, "R. 201 - Parque Atheneu", "Objetos foram furtados de residência sem moradores."),
    ("BO-2026-0943", "2026-08-16T23:25:00+00:00", "Roubo de Veículo", "alta", -16.7480, -49.3351, "Al. dos Buritis - Setor Garavelo", "Motorista abordado por dupla armada em cruzamento."),
]

# Cinquenta registros determinísticos adicionais, concentrados em dez regiões.
# As cinco ocorrências de cada região compartilham dia e turno para produzirem
# agrupamentos relevantes na visualização das manchas de calor.
LOCAIS_BO_ADICIONAIS = [
    ("Roubo a Transeunte", "alta", -16.6842, -49.2571, "Av. Goiás - Setor Central"),
    ("Furto de Veículo", "media", -16.7025, -49.2688, "R. 90 - Setor Oeste"),
    ("Roubo a Comércio", "alta", -16.6763, -49.2658, "R. T-30 - Setor Bueno"),
    ("Lesão Corporal", "alta", -16.7071, -49.2489, "Av. T-63 - Setor Sul"),
    ("Tráfico de Entorpecentes", "alta", -16.6901, -49.2795, "R. C-140 - Setor Coimbra"),
    ("Perturbação do Sossego", "baixa", -16.6688, -49.2721, "Al. dos Buritis - Campinas"),
    ("Furto em Residência", "media", -16.6702, -49.2489, "R. 1128 - Setor Marista"),
    ("Roubo de Veículo", "alta", -16.7502, -49.3390, "Av. Igualdade - Setor Garavelo"),
    ("Furto em Comércio", "media", -16.6354, -49.2612, "Av. Goiás Norte - Urias Magalhães"),
    ("Vias de Fato", "baixa", -16.7227, -49.1821, "Av. das Oliveiras - Jardim das Oliveiras"),
]

HORAS_BO_ADICIONAIS = [2, 8, 14, 20]
for indice in range(50):
    local_indice = indice % len(LOCAIS_BO_ADICIONAIS)
    repeticao = indice // len(LOCAIS_BO_ADICIONAIS)
    tipo, severidade, latitude, longitude, endereco = LOCAIS_BO_ADICIONAIS[local_indice]
    dia = 10 + (local_indice % 7)
    hora = HORAS_BO_ADICIONAIS[local_indice % len(HORAS_BO_ADICIONAIS)] + (repeticao % 2)
    BOLETINS_INICIAIS.append((
        f"BO-2026-{944 + indice:04d}",
        f"2026-08-{dia:02d}T{hora:02d}:{(indice * 7) % 60:02d}:00+00:00",
        tipo,
        severidade,
        latitude,
        longitude,
        endereco,
        f"Registro simulado {repeticao + 1} de {tipo.lower()} na região de {endereco}.",
    ))

DIAS_PT = ["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"]
TURNOS_PT = ["Manhã", "Tarde", "Noite", "Madrugada"]


def _normalize_datetime(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def _dia_semana_from_datetime(value: datetime) -> str:
    dias = ["SEGUNDA", "TERCA", "QUARTA", "QUINTA", "SEXTA", "SABADO", "DOMINGO"]
    return dias[_normalize_datetime(value).weekday()]


def _periodo_from_datetime(value: datetime) -> str:
    hora = _normalize_datetime(value).hour
    if 5 <= hora < 12:
        return "MANHA"
    if 12 <= hora < 18:
        return "TARDE"
    if 18 <= hora < 24:
        return "NOITE"
    return "MADRUGADA"


def _haversine_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    earth_radius = 6371.0
    d_lat = radians(lat2 - lat1)
    d_lon = radians(lon2 - lon1)
    a = sin(d_lat / 2) ** 2 + cos(radians(lat1)) * cos(radians(lat2)) * sin(d_lon / 2) ** 2
    c = 2 * atan2(sqrt(a), sqrt(1 - a))
    return earth_radius * c


def criar_boletim(db: Session, payload: schemas.BoletimOcorrenciaInput) -> schemas.BoletimOcorrenciaOutput:
    existente = db.query(models.BoletimOcorrencia).filter(models.BoletimOcorrencia.numero_bo == payload.numeroBO).first()
    if existente is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail={"erro": "VALIDATION_ERROR", "detalhes": ["O número do BO já foi cadastrado."]},
        )

    boletim = models.BoletimOcorrencia(
        numero_bo=payload.numeroBO,
        data_hora_ocorrencia=_normalize_datetime(payload.dataHoraOcorrencia),
        dia_semana=payload.diaSemana.value if payload.diaSemana else _dia_semana_from_datetime(payload.dataHoraOcorrencia),
        tipo_crime=payload.tipoCrime,
        severidade="media",
        descricao=payload.descricao,
        latitude=payload.localizacao.latitude,
        longitude=payload.localizacao.longitude,
        endereco=payload.localizacao.endereco,
        data_hora_criacao=datetime.now(tz=timezone.utc),
        status_processamento="INDEXADO_EM_TEMPO_REAL",
        status_ocorrencia=payload.status.value,
    )
    db.add(boletim)
    db.commit()
    db.refresh(boletim)

    return schemas.BoletimOcorrenciaOutput(
        id=UUID(str(boletim.id)),
        numeroBO=boletim.numero_bo,
        statusProcessamento=boletim.status_processamento,
        dataHoraCriacao=boletim.data_hora_criacao,
        status=boletim.status_ocorrencia,
    )


def _incidente_dashboard(boletim: models.BoletimOcorrencia) -> schemas.IncidenteDashboard:
    return schemas.IncidenteDashboard(
        id=boletim.numero_bo,
        type=boletim.tipo_crime,
        severity=boletim.severidade or "media",
        position=(boletim.latitude, boletim.longitude),
        address=boletim.endereco or "Endereço não informado",
        description=boletim.descricao or "Sem descrição adicional.",
        timestamp=boletim.data_hora_ocorrencia.strftime("%H:%M"),
        status=boletim.status_ocorrencia,
    )


def criar_incidente_dashboard(db: Session, payload: schemas.IncidenteDashboard) -> schemas.IncidenteDashboard:
    existente = db.query(models.BoletimOcorrencia).filter(models.BoletimOcorrencia.numero_bo == payload.id).first()
    if existente:
        raise HTTPException(status_code=400, detail={"erro": "VALIDATION_ERROR", "detalhes": [f"A ocorrência {payload.id} já existe."]})

    agora = datetime.now(tz=timezone.utc)
    try:
        hora, minuto = map(int, payload.timestamp.split(":"))
        data_ocorrencia = agora.replace(hour=hora, minute=minuto, second=0, microsecond=0)
    except (TypeError, ValueError):
        data_ocorrencia = agora
    boletim = models.BoletimOcorrencia(
        numero_bo=payload.id,
        data_hora_ocorrencia=data_ocorrencia,
        dia_semana=_dia_semana_from_datetime(data_ocorrencia),
        tipo_crime=payload.type,
        severidade=payload.severity.value,
        descricao=payload.description,
        latitude=payload.position[0],
        longitude=payload.position[1],
        endereco=payload.address,
        data_hora_criacao=agora,
        status_processamento="INDEXADO_EM_TEMPO_REAL",
        status_ocorrencia=payload.status.value,
    )
    db.add(boletim)
    db.commit()
    db.refresh(boletim)
    return _incidente_dashboard(boletim)


def _garantir_viaturas(db: Session) -> None:
    ids_existentes = {identificador for (identificador,) in db.query(models.Viatura.id).all()}
    for identificador, equipe, situacao, lat, lng, bateria, sinal, local, rota in VIATURAS_INICIAIS:
        if identificador in ids_existentes:
            continue
        db.add(models.Viatura(id=identificador, equipe=equipe, status=situacao, latitude=lat, longitude=lng, bateria=bateria, sinal=sinal, localizacao=local, rota=json.dumps(rota)))
    db.commit()


def _garantir_boletins(db: Session) -> None:
    numeros_existentes = {
        numero for (numero,) in db.query(models.BoletimOcorrencia.numero_bo).all()
    }
    agora = datetime.now(tz=timezone.utc)
    for numero, data_hora, tipo, severidade, lat, lng, endereco, descricao in BOLETINS_INICIAIS:
        if numero in numeros_existentes:
            continue
        ocorrencia = datetime.fromisoformat(data_hora)
        db.add(models.BoletimOcorrencia(
            numero_bo=numero,
            data_hora_ocorrencia=ocorrencia,
            dia_semana=_dia_semana_from_datetime(ocorrencia),
            tipo_crime=tipo,
            severidade=severidade,
            descricao=descricao,
            latitude=lat,
            longitude=lng,
            endereco=endereco,
            data_hora_criacao=agora,
            status_processamento="INDEXADO_EM_TEMPO_REAL",
            status_ocorrencia=(
                "fechado" if int(numero.rsplit("-", 1)[-1]) % 3 == 0 else "aberto"
            ),
        ))
    db.commit()


def _viatura_dashboard(viatura: models.Viatura) -> schemas.ViaturaDashboard:
    return schemas.ViaturaDashboard(
        id=viatura.id, crew=viatura.equipe, status=viatura.status,
        position=(viatura.latitude, viatura.longitude), battery=viatura.bateria,
        signal=viatura.sinal, location=viatura.localizacao, route=json.loads(viatura.rota),
    )


def obter_snapshot(db: Session) -> schemas.SnapshotCommandCenter:
    _garantir_viaturas(db)
    _garantir_boletins(db)
    boletins = db.query(models.BoletimOcorrencia).order_by(models.BoletimOcorrencia.data_hora_ocorrencia.desc()).all()
    unidades = db.query(models.Viatura).order_by(models.Viatura.id).all()
    grupos = defaultdict(list)
    for boletim in boletins:
        dia = DIAS_PT[boletim.data_hora_ocorrencia.weekday()]
        turno = {"MANHA": "Manhã", "TARDE": "Tarde", "NOITE": "Noite", "MADRUGADA": "Madrugada"}[_periodo_from_datetime(boletim.data_hora_ocorrencia)]
        grupos[(
            round(boletim.latitude, 4),
            round(boletim.longitude, 4),
            dia,
            turno,
            boletim.status_ocorrencia,
        )].append(boletim)
    maior_grupo = max((len(itens) for itens in grupos.values()), default=1)
    calor = []
    for (latitude, longitude, dia, turno, status_bo), itens in grupos.items():
        calor.append(schemas.PontoCalorDashboard(
            position=(latitude, longitude),
            intensity=round(len(itens) / maior_grupo, 2),
            days=[dia],
            shifts=[turno],
            status=status_bo,
            totalOccurrences=len(itens),
        ))
    return schemas.SnapshotCommandCenter(
        incidents=[_incidente_dashboard(item) for item in boletins],
        units=[_viatura_dashboard(item) for item in unidades],
        heatPoints=calor,
    )


def atualizar_status_viatura(db: Session, id_viatura: str, status_viatura: schemas.StatusViatura) -> schemas.ViaturaDashboard:
    _garantir_viaturas(db)
    viatura = db.get(models.Viatura, id_viatura)
    if not viatura:
        raise HTTPException(status_code=404, detail={"erro": "NOT_FOUND", "detalhes": [f"Viatura {id_viatura} não encontrada."]})
    viatura.status = status_viatura.value
    if status_viatura == schemas.StatusViatura.DISPONIVEL:
        viatura.rota = "[]"
        db.query(models.Despacho).filter(models.Despacho.id_viatura == id_viatura).delete()
    db.commit()
    db.refresh(viatura)
    return _viatura_dashboard(viatura)


def atualizar_posicao_viatura(
    db: Session,
    id_viatura: str,
    posicao: tuple[float, float],
) -> schemas.ViaturaDashboard:
    _garantir_viaturas(db)
    viatura = db.get(models.Viatura, id_viatura)
    if not viatura:
        raise HTTPException(
            status_code=404,
            detail={"erro": "NOT_FOUND", "detalhes": [f"Viatura {id_viatura} não encontrada."]},
        )
    viatura.latitude, viatura.longitude = posicao
    db.commit()
    db.refresh(viatura)
    return _viatura_dashboard(viatura)


def iniciar_patrulhamento(
    db: Session,
    id_viatura: str,
    rota: list[tuple[float, float]],
) -> schemas.ViaturaDashboard:
    _garantir_viaturas(db)
    viatura = db.get(models.Viatura, id_viatura)
    if not viatura:
        raise HTTPException(
            status_code=404,
            detail={"erro": "NOT_FOUND", "detalhes": [f"Viatura {id_viatura} não encontrada."]},
        )
    db.query(models.Despacho).filter(models.Despacho.id_viatura == id_viatura).delete()
    viatura.status = schemas.StatusViatura.PATRULHAMENTO.value
    viatura.rota = json.dumps(rota)
    db.commit()
    db.refresh(viatura)
    return _viatura_dashboard(viatura)


def despachar_viaturas(db: Session, id_ocorrencia: str) -> schemas.ResultadoDespacho:
    _garantir_viaturas(db)
    _garantir_boletins(db)
    ocorrencia = db.query(models.BoletimOcorrencia).filter(
        models.BoletimOcorrencia.numero_bo == id_ocorrencia
    ).first()
    if not ocorrencia:
        raise HTTPException(
            status_code=404,
            detail={"erro": "NOT_FOUND", "detalhes": [f"Ocorrência {id_ocorrencia} não encontrada."]},
        )

    quantidade = 2 if ocorrencia.severidade == "alta" else 1
    despachos_existentes = db.query(models.Despacho).filter(
        models.Despacho.id_ocorrencia == id_ocorrencia
    ).all()
    ids_selecionados = [despacho.id_viatura for despacho in despachos_existentes]

    faltantes = quantidade - len(ids_selecionados)
    if faltantes > 0:
        ocupadas = {identificador for (identificador,) in db.query(models.Despacho.id_viatura).all()}
        candidatas = db.query(models.Viatura).filter(
            models.Viatura.status != schemas.StatusViatura.DESLOCAMENTO.value
        ).all()
        candidatas = [viatura for viatura in candidatas if viatura.id not in ocupadas]
        candidatas.sort(key=lambda viatura: _haversine_km(
            viatura.latitude,
            viatura.longitude,
            ocorrencia.latitude,
            ocorrencia.longitude,
        ))
        if len(candidatas) < faltantes:
            raise HTTPException(
                status_code=409,
                detail={"erro": "NO_UNITS_AVAILABLE", "detalhes": ["Não há viaturas suficientes para atender a ocorrência."]},
            )
        for viatura in candidatas[:faltantes]:
            viatura.status = schemas.StatusViatura.DESLOCAMENTO.value
            db.add(models.Despacho(
                id_ocorrencia=id_ocorrencia,
                id_viatura=viatura.id,
                data_hora=datetime.now(tz=timezone.utc),
            ))
            ids_selecionados.append(viatura.id)
        db.commit()

    viaturas = db.query(models.Viatura).filter(models.Viatura.id.in_(ids_selecionados)).all()
    viaturas.sort(key=lambda viatura: ids_selecionados.index(viatura.id))
    return schemas.ResultadoDespacho(
        incidentId=id_ocorrencia,
        units=[_viatura_dashboard(viatura) for viatura in viaturas],
    )


def calcular_manchas_criminais(
    db: Session,
    data_inicio: date,
    data_fim: date,
    tipo_crime: str | None,
    dia_semana: schemas.DiaSemana | None,
    periodo: schemas.PeriodoDia | None,
    status_bo: schemas.StatusBoletim | None,
) -> schemas.ManchaCriminalResponse:
    query = db.query(models.BoletimOcorrencia)
    inicio = datetime.combine(data_inicio, time.min, tzinfo=timezone.utc)
    fim = datetime.combine(data_fim, time.max, tzinfo=timezone.utc)
    query = query.filter(models.BoletimOcorrencia.data_hora_ocorrencia >= inicio)
    query = query.filter(models.BoletimOcorrencia.data_hora_ocorrencia <= fim)
    if tipo_crime:
        query = query.filter(models.BoletimOcorrencia.tipo_crime == tipo_crime)
    if status_bo:
        query = query.filter(models.BoletimOcorrencia.status_ocorrencia == status_bo.value)

    boletins = query.all()
    filtrados = []
    for boletim in boletins:
        dia_calculado = boletim.dia_semana or _dia_semana_from_datetime(boletim.data_hora_ocorrencia)
        periodo_calculado = _periodo_from_datetime(boletim.data_hora_ocorrencia)
        if dia_semana and dia_calculado != dia_semana.value:
            continue
        if periodo and periodo_calculado != periodo.value:
            continue
        filtrados.append((boletim, dia_calculado, periodo_calculado))

    agrupados: dict[tuple[float, float, str | None], list[models.BoletimOcorrencia]] = defaultdict(list)
    for boletim, _, _ in filtrados:
        agrupados[(round(boletim.latitude, 4), round(boletim.longitude, 4), boletim.endereco)].append(boletim)

    total_pontos = len(filtrados)
    maior_grupo = max((len(lista) for lista in agrupados.values()), default=1)
    pontos = []
    for (latitude, longitude, endereco), lista in sorted(agrupados.items(), key=lambda item: len(item[1]), reverse=True):
        pontos.append(
            schemas.PontoMancha(
                localizacao=schemas.Localizacao(latitude=latitude, longitude=longitude, endereco=endereco),
                intensidade=round(len(lista) / maior_grupo, 2),
                totalOcorrencias=len(lista),
            )
        )

    return schemas.ManchaCriminalResponse(
        totalPontosAnalisados=total_pontos,
        diaSemanaAnalisado=dia_semana.value if dia_semana else "TODOS",
        periodoAnalisado=periodo.value if periodo else "TODOS",
        pontosCalor=pontos,
    )


def otimizar_rota(db: Session, payload: schemas.RequisicaoRota) -> schemas.RespostaRota:
    boletins = db.query(models.BoletimOcorrencia).all()
    if not boletins:
        return schemas.RespostaRota(
            idRota=uuid4(),
            idViatura=payload.idViatura,
            distanciaTotalKm=0.0,
            tempoEstimadoMinutos=0,
            pontosDePatrulhamento=[],
        )

    hotspots = defaultdict(list)
    for boletim in boletins:
        distancia = _haversine_km(
            payload.localizacaoAtualViatura.latitude,
            payload.localizacaoAtualViatura.longitude,
            boletim.latitude,
            boletim.longitude,
        )
        if distancia <= payload.raioAtuacaoKm:
            hotspots[(round(boletim.latitude, 4), round(boletim.longitude, 4), boletim.endereco)].append((boletim, distancia))

    ordenados = sorted(hotspots.items(), key=lambda item: (len(item[1]), -min(dist for _, dist in item[1])), reverse=True)
    pontos = []
    distancia_total = 0.0
    local_atual = payload.localizacaoAtualViatura
    for indice, ((latitude, longitude, endereco), ocorrencias) in enumerate(ordenados[:5], start=1):
        proxima_distancia = _haversine_km(local_atual.latitude, local_atual.longitude, latitude, longitude)
        distancia_total += proxima_distancia
        local_atual = schemas.Localizacao(latitude=latitude, longitude=longitude, endereco=endereco)
        pontos.append(
            schemas.Waypoint(
                ordem=indice,
                localizacao=local_atual,
                instrucao=f"Patrulhar {endereco or f'{latitude}, {longitude}'} por 15 minutos (Mancha crítica identificada)",
            )
        )

    tempo_estimado = int(round(distancia_total / 30.0 * 60.0))
    return schemas.RespostaRota(
        idRota=uuid4(),
        idViatura=payload.idViatura,
        distanciaTotalKm=round(distancia_total, 2),
        tempoEstimadoMinutos=tempo_estimado,
        pontosDePatrulhamento=pontos,
    )
