from datetime import datetime, timezone
from fastapi import FastAPI
from pydantic import BaseModel

app = FastAPI(title="DataGurukul Execution Service", version="0.1.0")


class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str


@app.get("/health", response_model=HealthResponse)
def health_check() -> HealthResponse:
    return HealthResponse(
        status="ok",
        service="execution",
        version="0.1.0",
        timestamp=datetime.now(timezone.utc).isoformat(),
    )
