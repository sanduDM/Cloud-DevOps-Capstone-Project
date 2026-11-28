# 🛍️ ShopEase – Cloud & DevOps Capstone Project

A full-stack e-commerce platform built, containerized, tested and deployed on AWS with a complete CI/CD pipeline and monitoring.

🔗 **Live website:** http://54.206.8.151
🔗 **Health check:** http://54.206.8.151/api/health

![Health Check](https://github.com/sanduDM/Cloud-DevOps-Capstone-Project/actions/workflows/health-check.yml/badge.svg)

## Features
- User registration and login (JWT authentication), with customer and admin roles
- Product catalog with live search, category filters and price sorting
- Shopping cart, checkout (cash on delivery) and order history
- Stock is checked and updated safely inside a database transaction
- Admin panel: sales dashboard (revenue, orders, 7-day chart, top products), product management and order status management

## Tech Stack
| Layer | Technology |
|---|---|
| Frontend | React 18, Vite, lucide-react |
| Backend | Node.js 20, Express, JWT, bcrypt |
| Database | PostgreSQL 16 (Amazon RDS in production) |
| Containers | Docker, Docker Compose, Nginx |
| CI/CD | GitHub Actions, Docker Hub |
| Cloud | AWS EC2, RDS, Elastic IP, CloudWatch, SNS |

## Architecture
![Architecture](docs/architecture.png)

## Project Structure
```
├── backend/                  # Express API, tests, Dockerfile
├── frontend/                 # React app, Nginx config, Dockerfile
├── docs/                     # Architecture diagram
├── monitoring/               # Monitoring documentation
├── .github/workflows/        # CI/CD and health check workflows
├── docker-compose.yml        # Local development (app + database)
├── docker-compose.prod.yml   # Production (images from Docker Hub, RDS database)
└── .env.example              # Environment variable template
```

## Run Locally
```bash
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

1. **test**: installs dependencies, runs the backend tests and builds the frontend
2. **docker**: builds and pushes `shopease-backend` and `shopease-frontend` images to Docker Hub
3. **deploy**: connects to the EC2 server over SSH, pulls the new images and restarts the containers

Pull requests into `main` and `develop` run the **test** job only.

## Cloud Infrastructure
- **EC2** (Ubuntu, t3.micro) with an Elastic IP, running the app with Docker Compose
- **Amazon RDS PostgreSQL** as the managed database, reachable only from the application server
- **Security groups** control access (HTTP open to the internet, database open only to the server)
- **Configuration** is kept in environment variables and a `.env` file on the server, so no secrets are stored in the repository

## Monitoring
- **CloudWatch alarms** on EC2 CPU (above 70%) and on instance status checks, with email alerts through SNS
- **Scheduled health check**: a GitHub Actions workflow calls `GET /api/health` every 15 minutes
- **Container logs**: `docker compose -f docker-compose.prod.yml logs backend`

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

