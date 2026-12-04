#!/bin/bash
#
# Seed Database Script
# Runs the V27 seed migration against a specified database
# Usage: ./scripts/seed-database.sh [local|demo|prod] [custom-jdbc-url]
#

set -e

PROFILE=${1:-local}
CUSTOM_URL=${2:-}

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Storm Market Database Seeder${NC}"
echo -e "${GREEN}========================================${NC}"
echo -e "Profile: ${YELLOW}$PROFILE${NC}"

# Load environment variables from .env if exists
if [ -f .env ]; then
    echo -e "${GREEN}Loading .env file...${NC}"
    export $(grep -v '^#' .env | xargs)
fi

# Determine database URL based on profile
case $PROFILE in
    local)
        DB_URL=${CUSTOM_URL:-${STORMMARKET_LOCAL_DB_URL:-jdbc:mysql://localhost:3306/stormmarket_local}}
        DB_USER=${STORMMARKET_LOCAL_DB_USERNAME:-stormmarket}
        DB_PASS=${STORMMARKET_LOCAL_DB_PASSWORD:-password}
        ;;
    demo)
        DB_URL=${CUSTOM_URL:-${STORMMARKET_DEMO_DB_URL:-jdbc:mysql://localhost:3306/stormmarket_demo}}
        DB_USER=${STORMMARKET_DEMO_DB_USERNAME:-stormmarket_demo}
        DB_PASS=${STORMMARKET_DEMO_DB_PASSWORD:-demo_password}
        ;;
    prod)
        echo -e "${RED}ERROR: Seeding production database is not allowed!${NC}"
        echo -e "${RED}The V27 seed migration is excluded from production profile.${NC}"
        exit 1
        ;;
    *)
        echo -e "${RED}Unknown profile: $PROFILE${NC}"
        echo "Usage: $0 [local|demo|prod] [custom-jdbc-url]"
        exit 1
        ;;
esac

echo -e "Database URL: ${YELLOW}$DB_URL${NC}"
echo -e "Database User: ${YELLOW}$DB_USER${NC}"

# Extract host and port for mysqladmin check
DB_HOST=$(echo $DB_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DB_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')

# Wait for database to be ready
echo -e "${YELLOW}Waiting for database...${NC}"
for i in {1..30}; do
    if mysqladmin ping -h "$DB_HOST" -P "$DB_PORT" -u "$DB_USER" -p"$DB_PASS" --silent 2>/dev/null; then
        echo -e "${GREEN}Database is ready!${NC}"
        break
    fi
    echo "Waiting... ($i/30)"
    sleep 2
done

# Run Flyway migration for seed data only (V27)
echo -e "${YELLOW}Running seed migration (V27)...${NC}"

# Use Maven to run Flyway with the seed migration
./mvnw flyway:migrate \
    -Dflyway.url="$DB_URL" \
    -Dflyway.user="$DB_USER" \
    -Dflyway.password="$DB_PASS" \
    -Dflyway.locations=filesystem:src/main/resources/db/migration \
    -Dflyway.target=27 \
    -Dflyway.baselineOnMigrate=true \
    -Dspring.profiles.active=$PROFILE

echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}Seed migration complete!${NC}"
echo -e "${GREEN}========================================${NC}"