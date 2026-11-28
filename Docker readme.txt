Your change			Command
Account Service code		docker compose up -d --build account-service
Transaction Service code	docker compose up -d --build transaction-service
Payment Service code		docker compose up -d --build payment-service
Fraud Detection code		docker compose up -d --build fraud-detection-service
Notification Service code	docker compose up -d --build notification-service
API Gateway code		docker compose up -d --build api-gateway
Multiple services		docker compose up -d --build

docker compose up -d		Starts existing containers; builds nothing unless needed to satisfy the configuration.
docker compose up		Starts existing containers; builds nothing unless needed to satisfy the configuration. Logs visible
docker compose up -d --build	Builds images and recreates containers when needed.
docker compose restart		Restarts containers without rebuilding images.
docker compose down		Stops and removes containers and the Compose network. Persistent named volumes remain.

docker compose logs -f --tail=500


Dockerfile = Instructions to package an individual microservice.

Docker Image = Packaged application.

Docker Compose = Starts and connects all packaged applications.


TO DO:
1. Complete DOcker setup - Change form localhost to specific container name with port
2. i want to create sepearte config for each microservice.
3. Volumes 