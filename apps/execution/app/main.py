from datetime import datetime, timezone
from typing import Any, Literal
from fastapi import FastAPI
from pydantic import BaseModel, Field
from app.sandbox import execute_python, execute_sql

app = FastAPI(title="DataGurukul Execution Service", version="0.1.0")


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str


class ExecuteRequest(BaseModel):
    language: Literal["SQL", "PYTHON"]
    code: str = Field(min_length=1, max_length=20000)


class ExecuteResponse(BaseModel):
    status: Literal["ok", "error"]
    durationMs: int
    columns: list[str]
    rows: list[dict[str, Any]]
    stdout: str
    error: str | None


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="execution",
        version="0.1.0",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@app.post("/execute", response_model=ExecuteResponse)
def run_code(req: ExecuteRequest) -> ExecuteResponse:
    if req.language == "SQL":
        return ExecuteResponse(**execute_sql(req.code))
    return ExecuteResponse(**execute_python(req.code))
