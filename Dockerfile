# Multi-stage Dockerfile for Storm Market Spring Boot Application
# Optimized for production with minimal attack surface

# =============================================================================
# Stage 1: Build the application using Maven
# =============================================================================
FROM docker.io/maven:3.9-eclipse-temurin-25 AS builder

WORKDIR /app

# Copy pom.xml first for dependency caching
COPY pom.xml .

# Retry Maven download with exponential backoff to handle rate limiting
# Uses POSIX sh compatible syntax (no pipefail, uses delay doubling)
RUN set -eu && \
    delay=2 && \
    for attempt in 1 2 3 4 5; do \
        if mvn dependency:go-offline -B; then \
            break; \
        elif [ $attempt -eq 5 ]; then \
            echo "Maven dependency download failed after 5 attempts" >&2; \
            exit 1; \
        else \
            echo "Maven dependency download failed (attempt $attempt/5), retrying in ${delay}s..." >&2; \
            sleep $delay; \
            delay=$((delay * 2)); \
        fi; \
    done

# Copy source code (JWT keys are loaded from environment variables in production,
# not from classpath defaults which would expose test keys)
COPY src ./src

# Build with Spring Boot plugin (JWT keys loaded from environment at runtime)
# Retry build with exponential backoff to handle transient network issues
RUN set -eu && \
    delay=2 && \
    for attempt in 1 2 3 4 5; do \
        if mvn clean package -DskipTests -B; then \
            break; \
        elif [ $attempt -eq 5 ]; then \
            echo "Maven build failed after 5 attempts" >&2; \
            exit 1; \
        else \
            echo "Maven build failed (attempt $attempt/5), retrying in ${delay}s..." >&2; \
            sleep $delay; \
            delay=$((delay * 2)); \
        fi; \
    done

# =============================================================================
# Stage 2: Create minimal runtime image
# =============================================================================
FROM docker.io/eclipse-temurin:25-jre-alpine AS runtime

# Install security updates and required tools
RUN apk add --no-cache \
    curl \
    dumb-init \
    && rm -rf /var/cache/apk/*

# Create non-root user for security
RUN addgroup -g 1000 -S stormmarket \
    && adduser -u 1000 -S stormmarket -G stormmarket

WORKDIR /app

# Copy the built JAR (JWT keys loaded from environment at runtime)
COPY --from=builder /app/target/stormmarket-*.jar app.jar

# Create directories for file uploads and set permissions
RUN mkdir -p /app/uploads/products \
    && chown -R stormmarket:stormmarket /app

# Switch to non-root user
USER stormmarket

# Health check endpoint
HEALTHCHECK --interval=30s --timeout=10s --start-period=40s --retries=3 \
    CMD curl -f http://localhost:8080/actuator/health || exit 1

# Expose application port
EXPOSE 8080

# Use dumb-init for proper signal handling
ENTRYPOINT ["dumb-init", "--"]

# Run the application
CMD ["java", \
     "-XX:+UseContainerSupport", \
     "-XX:MaxRAMPercentage=75.0", \
     "-Djava.security.egd=file:/dev/./urandom", \
     "-jar", "app.jar"]