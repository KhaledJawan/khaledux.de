# JobX crawler worker. Needs only outbound HTTPS (job sites + the JobX API); no inbound ports.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY jobx_worker ./jobx_worker

RUN useradd --create-home --uid 10001 jobx
USER jobx

HEALTHCHECK --interval=5m --timeout=10s CMD python -c "import jobx_worker" || exit 1
CMD ["python", "-m", "jobx_worker", "run"]
