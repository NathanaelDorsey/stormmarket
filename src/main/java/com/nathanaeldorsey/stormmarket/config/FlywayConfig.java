package com.nathanaeldorsey.stormmarket.config;

import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Flyway configuration with profile-specific migration locations.
 * <p>
 * Production profiles (prod, production) use only main migrations (V1-V26).
 * Demo and local profiles include both main and seed migrations (V1-V27).
 * Test profile disables Flyway (uses JPA create-drop).
 */
@Configuration
public class FlywayConfig {

    @Value("${spring.flyway.locations:classpath:db/migration}")
    private String[] mainLocations;

    @Value("${spring.flyway.seed-locations:classpath:db/seed}")
    private String[] seedLocations;

    @Value("${spring.flyway.baseline-on-migrate:true}")
    private boolean baselineOnMigrate;

    @Value("${spring.flyway.enabled:true}")
    private boolean enabled;

    /**
     * Production Flyway bean - only runs main migrations (V1-V26), no seed data.
     * Matches both "prod" and "production" profile names.
     */
    @Bean
    @Profile({"prod", "production"})
    public Flyway flywayProd(DataSource dataSource) {
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations(mainLocations)
                .baselineOnMigrate(baselineOnMigrate)
                .load();

        if (enabled) {
            flyway.migrate();
        }
        return flyway;
    }

    /**
     * Non-production Flyway bean - runs main migrations plus seed data.
     * Matches any profile except prod/production.
     */
    @Bean
    @Profile("!prod & !production")
    public Flyway flywayNonProd(DataSource dataSource) {
        String[] allLocations = new String[mainLocations.length + seedLocations.length];
        System.arraycopy(mainLocations, 0, allLocations, 0, mainLocations.length);
        System.arraycopy(seedLocations, 0, allLocations, mainLocations.length, seedLocations.length);

        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations(allLocations)
                .baselineOnMigrate(baselineOnMigrate)
                .load();

        if (enabled) {
            flyway.migrate();
        }
        return flyway;
    }

    /**
     * Test profile - Flyway disabled (uses JPA create-drop)
     * This bean won't be used due to flyway.enabled=false in application-test.yaml
     */
    @Bean
    @Profile("test")
    public Flyway flywayTest(DataSource dataSource) {
        // Flyway disabled in test profile - returns unconfigured instance
        return Flyway.configure().dataSource(dataSource).load();
    }
}
