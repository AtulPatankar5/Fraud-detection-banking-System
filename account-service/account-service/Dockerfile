
# ==========================================
# STAGE 1: BUILD APPLICATION
# ==========================================

FROM maven:3.9-eclipse-temurin-21 AS build

WORKDIR /app

# Copy Maven configuration first for dependency caching
COPY pom.xml .

# Download dependencies
RUN mvn dependency:go-offline -B

# Copy application source code
COPY src ./src

# Build executable JAR
RUN mvn clean package -DskipTests


# ==========================================
# STAGE 2: RUNTIME IMAGE
# ==========================================

FROM eclipse-temurin:21-jre

WORKDIR /app

# Create non-root user
RUN groupadd -r spring && useradd -r -g spring spring

# Copy only the executable JAR
COPY --from=build /app/target/*.jar app.jar

# Run as non-root user
USER spring

EXPOSE 8081

ENTRYPOINT ["java", "-jar", "app.jar"]
