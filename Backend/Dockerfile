# Wybrałem obraz `python:3.12-slim-bookworm`.
# Wersje `slim` (oparte na minimalnym Debianie) są idealnym kompromisem pomiędzy rozmiarem obrazu a bezproblemową instalacją zależności (tzw. kół - wheels) dla Pythona.
# W przeciwieństwie do obrazów opartych na Alpine, nie wymagają one instalacji dodatkowych kompilatorów C (co jest często potrzebne dla paczek takich jak psycopg2 czy cryptography), co skraca czas budowy i zmniejsza ryzyko błędów.

FROM python:3.12-slim-bookworm

# Ustawienie zmiennych środowiskowych ułatwiających pracę z Pythonem w kontenerze
ENV PYTHONDONTWRITEBYTECODE=1
ENV PYTHONUNBUFFERED=1

WORKDIR /app

# Aktualizacja systemu i instalacja zależności systemowych (jeśli byłyby potrzebne np. do bazy)
RUN apt-get update && apt-get install -y --no-install-recommends \
    gcc \
    libpq-dev \
    && rm -rf /var/lib/apt/lists/*

# Skopiowanie pliku requirements.txt i instalacja zależności
COPY requirements.txt /app/
RUN pip install --no-cache-dir -r requirements.txt

# Skopiowanie reszty kodu aplikacji
COPY . /app/

# Port, na którym będzie działać gunicorn
EXPOSE 8000

# Uruchomienie migracji, a po nich serwera Gunicorn
CMD ["sh", "-c", "python manage.py makemigrations Backend_API && python manage.py migrate && gunicorn Backend_config.wsgi:application --bind 0.0.0.0:8000"]

