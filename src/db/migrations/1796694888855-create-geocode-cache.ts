import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateGeocodeCache1796694888855 implements MigrationInterface {
    name = 'CreateGeocodeCache1796694888855'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "geocode_cache" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "query" character varying(500) NOT NULL, "latitude" double precision NOT NULL, "longitude" double precision NOT NULL, "formatted_address" character varying(500) NOT NULL, "partial_match" boolean NOT NULL DEFAULT false, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, CONSTRAINT "PK_c3054cc8018073a1aa1beed4a2a" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_4f8147f1b92a0e0e0987fc2fbb" ON "geocode_cache"  ("expires_at") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_geocode_cache_query" ON "geocode_cache"  ("query") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."uq_geocode_cache_query"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_4f8147f1b92a0e0e0987fc2fbb"`);
        await queryRunner.query(`DROP TABLE "geocode_cache"`);
    }

}
