# Hosted Resume Matcher. Build from the project root:
#   docker build -f app/Dockerfile -t resume-matcher .
# The image holds scrubbed resume text. Keep it in a private registry and never push it to a public one.
FROM python:3.12-slim

ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1 PYTHONPATH=/srv/src RM_HOSTED=1 PORT=8080
WORKDIR /srv

RUN pip install --no-cache-dir numpy==2.5.5 onnxruntime==1.32.0 tokenizers==0.23.3 nltk==3.10.4 pandas==3.1.2 requests==2.34.2 huggingface_hub==1.33.0 pypdf==7.3.1

COPY src ./src
COPY app ./app
COPY data/processed ./data/processed
COPY data/index ./data/index
COPY data/embeddings ./data/embeddings
COPY models ./models

RUN useradd --system --no-create-home matcher
USER matcher

EXPOSE 8080
# RM_PASSWORD and RM_HOSTS come from the host's secret settings, never from this file.
CMD ["python", "-B", "-m", "app.server", "--hosted", "--no-browser"]
