# 🛍️ ShopEase – Cloud & DevOps Capstone
Full-stack e-commerce store: product catalog with search, cart, checkout, order history, and an admin panel with a sales dashboard.

**Stack:** React + Vite, Node.js/Express, PostgreSQL, Docker & Compose, GitHub Actions CI/CD, AWS (EC2, RDS, S3, CloudWatch).

Live demo: http://54.206.8.151

## Run locally
```
cp .env.example .env
docker compose up --build
```
Open http://localhost. The first registered user becomes the **admin**.

## Features
- Customers: browse, search, filter by category, cart, checkout, order history
- Admin: dashboard (revenue, orders, top products, 7-day sales), product CRUD, order status management
- `/api/health` endpoint for monitoring
