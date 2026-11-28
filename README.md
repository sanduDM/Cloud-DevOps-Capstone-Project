# 🛍️ ShopEase – Cloud & DevOps Capstone

Full-stack e-commerce store: product catalog with search, cart, checkout, order history, and an admin panel with a sales dashboard. Built, containerized, tested and deployed on AWS with a complete CI/CD pipeline and monitoring.

🔗 **Live demo:** http://54.206.8.151
🔗 **Health check:** http://54.206.8.151/api/health

**Stack:** React + Vite, Node.js/Express, PostgreSQL (Amazon RDS), Docker & Compose, GitHub Actions CI/CD, AWS (EC2, RDS, CloudWatch, SNS).

## Features
- Login and registration with JWT authentication. The first registered user becomes the **admin**
- **Customers:** browse, search, filter by category, sort by price, cart, checkout (cash on delivery), order history
- **Admin:** dashboard (revenue, orders, top products, 7-day sales), product management (add, edit, delete), order status management
- Stock is checked and reduced inside a database transaction
- `/api/health` endpoint for monitoring

## Architecture

```mermaid
flowchart LR
  Dev["Developer"] -->|"push / PR"| GH["GitHub Repo"]
  GH --> GA["GitHub Actions: test, build, deploy"]
  GA -->|"push images"| DH["Docker Hub"]
  GA -->|"SSH deploy"| EC2
  DH -->|"docker pull"| EC2
  User["User Browser"] -->|"HTTP 80"| EIP["Elastic IP 54.206.8.151"]
  EIP --> EC2
  subgraph EC2["AWS EC2 - Docker Compose"]
    FE["Frontend: Nginx + React"] --> BE["Backend: Node.js API"]
  end
  BE -->|"SQL over SSL"| RDS[("Amazon RDS PostgreSQL")]
  CW["CloudWatch Alarms"] --> SNS["SNS Email Alerts"]
  CW -.->|"monitors"| EC2
```

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, lucide-react |
| Backend | Node.js 20, Express, JWT, bcrypt |
| Database | PostgreSQL 16 (Amazon RDS in production) |
| Containers | Docker, Docker Compose, Nginx |
| CI/CD | GitHub Actions, Docker Hub |
| Cloud | AWS EC2, RDS, Elastic IP, CloudWatch, SNS |

## Project Structure
```
├── backend/                  # Express API, tests, Dockerfile
├── frontend/                 # React app, Nginx config, Dockerfile
├── monitoring/               # Monitoring documentation
├── .github/workflows/        # CI/CD and health check workflows
├── docker-compose.yml        # Local development (app + database)
├── docker-compose.prod.yml   # Production (images from Docker Hub, RDS database)
└── .env.example              # Environment variable template
```

## Run locally
```
cp .env.example .env
docker compose up --build
```
Open http://localhost (or the port set in `WEB_PORT`, for example `WEB_PORT=8080` in `.env`). The first registered user becomes the **admin**.

## Git Workflow
- `main`: production, every push is deployed
- `develop`: integration branch
- `feature/*`: short-lived branches merged through pull requests

## CI/CD Pipeline
On every push to `main`, GitHub Actions (`.github/workflows/ci-cd.yml`) runs three jobs in order:

1. **test:** installs dependencies, runs the backend tests and builds the frontend
2. **docker:** builds and pushes the `shopease-backend` and `shopease-frontend` images to Docker Hub
3. **deploy:** connects to the EC2 server over SSH, pulls the new images and restarts the containers

Pull requests into `main` and `develop` run the **test** job only.

## Cloud Infrastructure
- **EC2** (Ubuntu, t3.micro) with an Elastic IP, running the app with Docker Compose
- **Amazon RDS PostgreSQL** as the managed database, reachable only from the application server
- **Security groups** control access (HTTP open to the internet, database open only to the server)
- **Configuration** is kept in environment variables and a `.env` file on the server, so no secrets are stored in the repository

## Monitoring
- **CloudWatch alarms** on EC2 CPU (above 70%) and on instance status checks, with email alerts through SNS
- **Scheduled health check:** a GitHub Actions workflow calls `GET /api/health` every 15 minutes
- **Container logs:** `docker compose -f docker-compose.prod.yml logs backend`

Details and AWS CLI commands: [monitoring/README.md](monitoring/README.md)

## API Overview
| Method | Endpoint | Access |
|---|---|---|
| GET | `/api/health` | Public |
| POST | `/api/auth/register`, `/api/auth/login` | Public |
| GET | `/api/products` | Public |
| POST / PUT / DELETE | `/api/products` | Admin |
| POST / GET | `/api/orders` | Logged-in users |
| PUT | `/api/orders/:id/status` | Admin |
| GET | `/api/stats` | Admin |

