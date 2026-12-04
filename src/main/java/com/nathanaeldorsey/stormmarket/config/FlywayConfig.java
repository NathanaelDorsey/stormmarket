package com.nathanaeldorsey.stormmarket.config;

import javax.sql.DataSource;
import org.flywaydb.core.Flyway;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.Profile;

/**
 * Flyway configuration with profile-specific migration control.
 * <p>
 * Production profiles (prod, production) exclude the seed data migration (V27).
 * Demo and local profiles include all migrations including seed data.
 * Test profile disables Flyway (uses JPA create-drop).
 */
@Configuration
public class FlywayConfig {

    @Value("${spring.flyway.locations:classpath:db/migration}")
    private String[] locations;

    @Value("${spring.flyway.baseline-on-migrate:true}")
    private boolean baselineOnMigrate;

    @Value("${spring.flyway.enabled:true}")
    private boolean enabled;

    /**
     * Production Flyway bean - excludes seed migration (V27__seed_dev_data.sql)
     * Matches both "prod" and "production" profile names.
     */
    @Bean
    @Profile({"prod", "production"})
    public Flyway flywayProd(DataSource dataSource) {
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations(locations)
                .baselineOnMigrate(baselineOnMigrate)
                // Exclude seed migration by pattern - only run V1 through V26
                .ignoreMigrationPatterns("V27*")
                .load();

        if (enabled) {
            flyway.migrate();
        }
        return flyway;
    }

    /**
     * Non-production Flyway bean - includes all migrations including seed data
     * Matches any profile except prod/production.
     */
    @Bean
    @Profile("!prod & !production")
    public Flyway flywayNonProd(DataSource dataSource) {
        Flyway flyway = Flyway.configure()
                .dataSource(dataSource)
                .locations(locations)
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
