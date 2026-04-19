# AWS Message Board

Prosta, asynchroniczna aplikacja Message Board podzielona na Backend (Django DRF) i Frontend (Vanilla JS/HTML). Aplikacja została przygotowana z naciskiem na łatwe wdrożenie w środowisku edukacyjnym AWS (Learner Lab), z wykorzystaniem Terraform do warstwy IaC (Infrastructure as Code) i AWS Cognito do autoryzacji.

## Struktura projektu

- `Backend/` - Aplikacja Django, plik definicji `Dockerfile` służący do obsługi gunicorna.
- `Frontend/` - Pliki powiązane z warstwą wizualną połączone przez plik konfiguracyjny z Nginx.
- `main.tf` - Główny szablon Terraform dla AWS Elastic Beanstalk, usług S3, RDS i Cognito. Zawiera implementację wymogów LabRole.
- `docker-compose.yml` - Środowisko lokalne.

---

## 1. Uruchomienie lokalnie (Docker Compose)

Do pracy nad aplikacją lokalnie, używamy `docker-compose`. Uruchamia ono środowisko składające się z Frontendu (Nginx), Backendu (Django z Gunicorn) oraz bazy danych (PostgreSQL).

1. Upewnij się, że masz zainstalowanego **Dockera** oraz **Docker Compose**.
2. W katalogu głównym projektu (tam gdzie obok jest plik `docker-compose.yml`) wywołaj:
   ```bash
   docker-compose up --build
   ```
3. Aplikacja Frontend będzie dostępna pod: `http://localhost:80`
4. Aplikacja Backend będzie dostępna pod: `http://localhost:8000/api/`

*(Uwaga: bez uzupełnienia zmiennych AWS Cognito i S3 w `.env` i `Frontend/app.js` nie zadziała autoryzacja oraz wgrywanie plików. Warto wdrożyć Cognito przez Terraform nawet dla testów lokalnych).*

---

## 2. Wdrożenie infrastruktury AWS (Terraform)

Zalecane jest uprzednie uwierzytelnienie się w AWS (np. poprzez wklejenie konfiguracji `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` oraz `AWS_SESSION_TOKEN` ze środowiska Learner Lab do konsoli, powiązanej z `LabRole`).

1. Zaloguj się do swojego środowiska CLI podając zmienne sesyjne.
2. Inicjalizacja platformy Terraform:
   ```bash
   terraform init
   ```
3. Weryfikacja planu i jego spójności z kontem w AWS:
   ```bash
   terraform plan
   ```
4. Zbudowanie (wdrożenie) zdefiniowanej w środowisku aplikacji chmurowej:
   ```bash
   terraform apply
   ```
   *(Zatwierdź akcję wpisując `yes`)*.

---

## 3. Konfiguracja zmiennych środowiskowych u Klienta

Gdy Terraform utworzy architekturę w chmurze AWS (S3, RDS, Cognito, EB):
1. **Odszukaj identyfikatory Cognito:** Znajdź User Pool ID i App Client ID dla `chat-user-pool` z konsoli Cognito.
2. **Odszukaj URL aplikacji Backend:** Zobacz adres URL aplikacji Elastic Beanstalk backendowej. 
3. **Odwiedź plik `Frontend/app.js`** i zaktualizuj globalne konfiguracje znajdujące się na jego szczycie:
```javascript
// ==========================================
// CONFIGURATION - Update these post-deploy
// ==========================================
const API_URL = 'http://twoj-adres-eb-backend-url/api';
const USER_POOL_ID = 'twoj_user_pool_id';
const CLIENT_ID = 'twoj_app_client_id';
const REGION = 'us-east-1';
```
4. Zredeployuj zmiany Frontendu. Baza danych oraz zmienne S3 zostały już automatycznie przypisane przez Terraform w `main.tf` do Elastic Beanstalk (tzw. ustawienia środowiskowe `aws:elasticbeanstalk:application:environment`).

