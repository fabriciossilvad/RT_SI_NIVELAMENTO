from datetime import datetime
from enum import Enum
from typing import Annotated
from uuid import UUID

from pydantic import BaseModel, Field, field_validator


class DiaSemana(str, Enum):
    SEGUNDA = "SEGUNDA"
    TERCA = "TERCA"
    QUARTA = "QUARTA"
    QUINTA = "QUINTA"
    SEXTA = "SEXTA"
    SABADO = "SABADO"
    DOMINGO = "DOMINGO"


class PeriodoDia(str, Enum):
    MANHA = "MANHA"
    TARDE = "TARDE"
    NOITE = "NOITE"
    MADRUGADA = "MADRUGADA"


class StatusBoletim(str, Enum):
    ABERTO = "aberto"
    FECHADO = "fechado"


class Localizacao(BaseModel):
    latitude: float
    longitude: float
    endereco: str | None = None


class BoletimOcorrenciaInput(BaseModel):
    numeroBO: str
    dataHoraOcorrencia: datetime
    diaSemana: DiaSemana | None = None
    tipoCrime: str
    descricao: str | None = None
    localizacao: Localizacao
    status: StatusBoletim = StatusBoletim.ABERTO

    @field_validator("dataHoraOcorrencia")
    @classmethod
    def validar_data_hora(cls, value: datetime) -> datetime:
        return value


class BoletimOcorrenciaOutput(BaseModel):
    id: UUID
    numeroBO: str
    statusProcessamento: str
    dataHoraCriacao: datetime
    status: StatusBoletim


class PontoMancha(BaseModel):
    localizacao: Localizacao
    intensidade: float
    totalOcorrencias: int


class ManchaCriminalResponse(BaseModel):
    totalPontosAnalisados: int
    diaSemanaAnalisado: str
    periodoAnalisado: str
    pontosCalor: list[PontoMancha]


class RequisicaoRota(BaseModel):
    idViatura: str
    localizacaoAtualViatura: Localizacao
    raioAtuacaoKm: float = 5.0


class Waypoint(BaseModel):
    ordem: int
    localizacao: Localizacao
    instrucao: str


class RespostaRota(BaseModel):
    idRota: UUID
    idViatura: str
    distanciaTotalKm: float
    tempoEstimadoMinutos: int
    pontosDePatrulhamento: list[Waypoint]


class Severidade(str, Enum):
    ALTA = "alta"
    MEDIA = "media"
    BAIXA = "baixa"


class StatusViatura(str, Enum):
    PATRULHAMENTO = "patrulhamento"
    DESLOCAMENTO = "deslocamento"
    DISPONIVEL = "disponivel"


class IncidenteDashboard(BaseModel):
    id: str
    type: str
    severity: Severidade
    position: tuple[float, float]
    address: str
    description: str
    timestamp: str
    status: StatusBoletim = StatusBoletim.ABERTO


class ViaturaDashboard(BaseModel):
    id: str
    crew: str
    status: StatusViatura
    position: tuple[float, float]
    battery: int = Field(ge=0, le=100)
    signal: int = Field(ge=0, le=100)
    location: str
    route: list[tuple[float, float]]


class PontoCalorDashboard(BaseModel):
    position: tuple[float, float]
    intensity: float = Field(ge=0, le=1)
    days: list[str]
    shifts: list[str]
    status: StatusBoletim
    totalOccurrences: int = Field(ge=1)


class SnapshotCommandCenter(BaseModel):
    incidents: list[IncidenteDashboard]
    units: list[ViaturaDashboard]
    heatPoints: list[PontoCalorDashboard]


class AtualizacaoStatusViatura(BaseModel):
    status: StatusViatura


class AtualizacaoPosicaoViatura(BaseModel):
    position: tuple[
        Annotated[float, Field(ge=-90, le=90)],
        Annotated[float, Field(ge=-180, le=180)],
    ]


class PlanejamentoPatrulhamento(BaseModel):
    route: list[tuple[
        Annotated[float, Field(ge=-90, le=90)],
        Annotated[float, Field(ge=-180, le=180)],
    ]] = Field(min_length=2)


class ResultadoDespacho(BaseModel):
    incidentId: str
    units: list[ViaturaDashboard]
