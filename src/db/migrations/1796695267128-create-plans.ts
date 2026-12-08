import { MigrationInterface, QueryRunner } from "typeorm";

export class CreatePlans1796695267128 implements MigrationInterface {
    name = 'CreatePlans1796695267128'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`CREATE TABLE "plans" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "delivery_date" date NOT NULL, "status" character varying(20) NOT NULL DEFAULT 'PENDING', "distance_source" character varying(20), "total_distance_km" numeric(12,2), "error_message" text, "created_by_uuid" uuid NOT NULL, CONSTRAINT "PK_90304db6cb3a8d7d17601328b25" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_d2706bb97b7d39b7cd0724c2ee" ON "plans"  ("delivery_date") `);
        await queryRunner.query(`CREATE INDEX "IDX_07a271532d59026caf4bd96fb5" ON "plans"  ("created_by_uuid") `);
        await queryRunner.query(`CREATE TABLE "plan_routes" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "plan_uuid" uuid NOT NULL, "vehicle_uuid" uuid NOT NULL, "distance_km" numeric(12,2) NOT NULL, "load_kg" numeric(10,2) NOT NULL, CONSTRAINT "PK_d3aeb49feb41e7f16d2081c8da8" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_ccf7d736cb5821c90da94a492f" ON "plan_routes"  ("vehicle_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_plan_routes_plan_vehicle" ON "plan_routes"  ("plan_uuid", "vehicle_uuid") `);
        await queryRunner.query(`CREATE TABLE "plan_stops" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "route_uuid" uuid NOT NULL, "order_uuid" uuid NOT NULL, "position" integer NOT NULL, CONSTRAINT "PK_2bebc9540153b60c3c35a75f29d" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_b7af8d29fb1522a8f0561d01cd" ON "plan_stops"  ("order_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_plan_stops_route_order" ON "plan_stops"  ("route_uuid", "order_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_plan_stops_route_position" ON "plan_stops"  ("route_uuid", "position") `);
        await queryRunner.query(`CREATE TABLE "plan_unassigned_orders" ("created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "uuid" uuid NOT NULL DEFAULT uuid_generate_v4(), "plan_uuid" uuid NOT NULL, "order_uuid" uuid NOT NULL, CONSTRAINT "PK_b6972d08462ed646aa3e544db90" PRIMARY KEY ("uuid"))`);
        await queryRunner.query(`CREATE INDEX "IDX_93f38273d71acfed12afa5aa6f" ON "plan_unassigned_orders"  ("order_uuid") `);
        await queryRunner.query(`CREATE UNIQUE INDEX "uq_plan_unassigned_plan_order" ON "plan_unassigned_orders"  ("plan_uuid", "order_uuid") `);
        await queryRunner.query(`ALTER TABLE "plans" ADD CONSTRAINT "FK_07a271532d59026caf4bd96fb55" FOREIGN KEY ("created_by_uuid") REFERENCES "users"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_routes" ADD CONSTRAINT "FK_3c8382408c958724fc86ec2cfd6" FOREIGN KEY ("plan_uuid") REFERENCES "plans"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_routes" ADD CONSTRAINT "FK_ccf7d736cb5821c90da94a492fd" FOREIGN KEY ("vehicle_uuid") REFERENCES "vehicles"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_stops" ADD CONSTRAINT "FK_ed6b955e483a90b643a965bbb3a" FOREIGN KEY ("route_uuid") REFERENCES "plan_routes"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_stops" ADD CONSTRAINT "FK_b7af8d29fb1522a8f0561d01cdd" FOREIGN KEY ("order_uuid") REFERENCES "orders"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_unassigned_orders" ADD CONSTRAINT "FK_b85b3e7fe1aa63cac5248308a3f" FOREIGN KEY ("plan_uuid") REFERENCES "plans"("uuid") ON DELETE CASCADE ON UPDATE NO ACTION`);
        await queryRunner.query(`ALTER TABLE "plan_unassigned_orders" ADD CONSTRAINT "FK_93f38273d71acfed12afa5aa6f5" FOREIGN KEY ("order_uuid") REFERENCES "orders"("uuid") ON DELETE RESTRICT ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`ALTER TABLE "plan_unassigned_orders" DROP CONSTRAINT "FK_93f38273d71acfed12afa5aa6f5"`);
        await queryRunner.query(`ALTER TABLE "plan_unassigned_orders" DROP CONSTRAINT "FK_b85b3e7fe1aa63cac5248308a3f"`);
        await queryRunner.query(`ALTER TABLE "plan_stops" DROP CONSTRAINT "FK_b7af8d29fb1522a8f0561d01cdd"`);
        await queryRunner.query(`ALTER TABLE "plan_stops" DROP CONSTRAINT "FK_ed6b955e483a90b643a965bbb3a"`);
        await queryRunner.query(`ALTER TABLE "plan_routes" DROP CONSTRAINT "FK_ccf7d736cb5821c90da94a492fd"`);
        await queryRunner.query(`ALTER TABLE "plan_routes" DROP CONSTRAINT "FK_3c8382408c958724fc86ec2cfd6"`);
        await queryRunner.query(`ALTER TABLE "plans" DROP CONSTRAINT "FK_07a271532d59026caf4bd96fb55"`);
        await queryRunner.query(`DROP INDEX "public"."uq_plan_unassigned_plan_order"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_93f38273d71acfed12afa5aa6f"`);
        await queryRunner.query(`DROP TABLE "plan_unassigned_orders"`);
        await queryRunner.query(`DROP INDEX "public"."uq_plan_stops_route_position"`);
        await queryRunner.query(`DROP INDEX "public"."uq_plan_stops_route_order"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_b7af8d29fb1522a8f0561d01cd"`);
        await queryRunner.query(`DROP TABLE "plan_stops"`);
        await queryRunner.query(`DROP INDEX "public"."uq_plan_routes_plan_vehicle"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_ccf7d736cb5821c90da94a492f"`);
        await queryRunner.query(`DROP TABLE "plan_routes"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_07a271532d59026caf4bd96fb5"`);
        await queryRunner.query(`DROP INDEX "public"."IDX_d2706bb97b7d39b7cd0724c2ee"`);
        await queryRunner.query(`DROP TABLE "plans"`);
    }

}
