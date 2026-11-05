import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateWarehouses1793841098284 implements MigrationInterface {
    name = 'CreateWarehouses1793841098284'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "warehouses" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "name" citext NOT NULL, "address_line_1" character varying(255) NOT NULL, "address_line_2" character varying(255), "city" character varying(100) NOT NULL, "state" character varying(100) NOT NULL, "zip_code" character varying(20), "latitude" double precision, "longitude" double precision, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_1a748afc0aeaf683e7d7e85bc76" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_warehouses_name" ON "warehouses"  ("name") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."uq_warehouses_name"`);
        await queryRunner.query(`DROP TABLE "warehouses"`);
    }

}
