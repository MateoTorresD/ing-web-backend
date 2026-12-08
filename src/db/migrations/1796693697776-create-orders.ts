import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateOrders1796693697776 implements MigrationInterface {
    name = 'CreateOrders1796693697776'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "orders" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "delivery_date" date NOT NULL, "reference" character varying(100) NOT NULL, "address" character varying(255) NOT NULL, "city" character varying(100), "weight_kg" numeric(10,2) NOT NULL, "customer_name" character varying(150), "phone" character varying(50), "notes" text, "latitude" double precision, "longitude" double precision, "geocoding_status" character varying(20) NOT NULL DEFAULT 'PENDING', "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_04a64e7c04376e27182f8c0fa17" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_332e866fb5dbb25f31d9ae7da0" ON "orders"  ("delivery_date") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_orders_delivery_date_reference" ON "orders"  ("delivery_date", "reference") `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`DROP INDEX "public"."uq_orders_delivery_date_reference"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_332e866fb5dbb25f31d9ae7da0"`);
        await queryRunner.query(`DROP TABLE "orders"`);
    }

}
