"""POST /api/assist: asistente de uso de la app, separado de /api/consult y de /api/rooms."""
from typing import Literal, Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, ConfigDict, Field

from services.assist import ASSIST_ROUTES, generate_assist
from services.llm import LLMError

router = APIRouter()


class AssistTurn(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra='forbid')
    role: Literal['user', 'assistant']
    content: str = Field(min_length=1, max_length=300)


# Entrada: mensaje actual e historial opcional; campos extra (perfil, fotos, consultas) se rechazan.
class AssistQuery(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra='forbid')
    message: str = Field(min_length=2, max_length=200)
    history: Optional[list[AssistTurn]] = Field(default=None, max_length=6)


class AssistReply(BaseModel):
    route: Optional[Literal[ASSIST_ROUTES]]
    reply: str
    source: Literal['llm', 'regla-dosis', 'derivacion']
    notice: str


@router.post('/api/assist', response_model=AssistReply)
async def assist(query: AssistQuery):
    history = [turn.model_dump() for turn in query.history or []]
    try:
        return AssistReply(**await generate_assist(query.message, history))
    except LLMError as ex:
        raise HTTPException(status_code=ex.status_code, detail=ex.detail) from ex
