import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateVehicles1796600734250 implements MigrationInterface {
    name = 'CreateVehicles1796600734250'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "vehicles" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "departure_warehouse_uuid" uuid NOT NULL, "arrival_warehouse_uuid" uuid NOT NULL, "driver_uuid" uuid, "plate" character varying(10) NOT NULL, "name" character varying(100) NOT NULL, "capacity" numeric(10,2) NOT NULL, "is_active" boolean NOT NULL DEFAULT true, CONSTRAINT "PK_44081a0503cec549614d57eba9a" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d68f6c10b9069dce0f4774e5f1" ON "vehicles"  ("departure_warehouse_uuid") `);
        await queryRunner.query(`CREATE INDEX "IDX_6e1f047d2dab24c5b0e4c0674e" ON "vehicles"  ("arrival_warehouse_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_vehicles_driver" ON "vehicles"  ("driver_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_vehicles_plate" ON "vehicles"  ("plate") `);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_d68f6c10b9069dce0f4774e5f10" FOREIGN KEY ("departure_warehouse_uuid") REFERENCES "warehouses"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_6e1f047d2dab24c5b0e4c0674e0" FOREIGN KEY ("arrival_warehouse_uuid") REFERENCES "warehouses"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "vehicles" ADD CONSTRAINT "FK_798d6629273b7c9ae173109d38e" FOREIGN KEY ("driver_uuid") REFERENCES "users"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_798d6629273b7c9ae173109d38e"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_6e1f047d2dab24c5b0e4c0674e0"`);
        await queryRunner.query(`ALTER TABLE "vehicles" DROP CONSTRAINT "FK_d68f6c10b9069dce0f4774e5f10"`);
        await queryRunner.query(`DROP INDEX "public"."uq_vehicles_plate"`);
        await queryRunner.query(`DROP INDEX "public"."uq_vehicles_driver"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_6e1f047d2dab24c5b0e4c0674e"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d68f6c10b9069dce0f4774e5f1"`);
        await queryRunner.query(`DROP TABLE "vehicles"`);
    }

}
