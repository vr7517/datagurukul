FROM python:3.12-slim

WORKDIR /app

# Run as non-root user for isolation
RUN useradd --create-home --shell /bin/false sandbox

COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app

USER sandbox
EXPOSE 8000

CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
