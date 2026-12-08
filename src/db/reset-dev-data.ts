/**
 * DEVELOPMENT ONLY. Deletes ALL the data of the database (users, warehouses,
 * vehicles, orders, plans...) and creates a small set of test data.
 * Roles and the migrations history are kept.
 *
 * Usage:  DEV_SEED_PASSWORD='...' npm run db:dev-reset -- --yes
 *
 * The admin is created from the SEED_* variables of the .env file.
 */
import * as argon2 from 'argon2';
import { EntityManager } from 'typeorm';
import dataSource from './data-source';
import { Person } from '../persons/entities/person.entity';
import { Role } from '../roles/entities/role.entity';
import { RoleName } from '../roles/enums/role-name.enum';
import { User } from '../users/entities/user.entity';
import { Vehicle } from '../vehicles/entities/vehicle.entity';
import { Warehouse } from '../warehouses/entities/warehouse.entity';

const LOCAL_HOSTS = ['localhost', '127.0.0.1', '::1'];

// Tables to empty. `roles` and `migrations` are NOT touched.
const TABLES_TO_TRUNCATE = [
  'plan_stops',
  'plan_unassigned_orders',
  'plan_routes',
  'plans',
  'vehicles',
  'orders',
  'geocode_cache',
  'warehouses',
  'refresh_tokens',
  'users',
  'persons',
];

interface TestUser {
  firstName: string;
  lastName: string;
  username: string;
  email: string;
  role: RoleName;
}

const PLANNER: TestUser = {
  firstName: 'Paula',
  lastName: 'Planificadora',
  username: 'planificador1',
  email: 'planificador1@prueba.com',
  role: RoleName.PLANNER,
};

const DRIVERS: TestUser[] = [
  {
    firstName: 'Carlos',
    lastName: 'Conductor',
    username: 'conductor1',
    email: 'conductor1@prueba.com',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Diana',
    lastName: 'Conductora',
    username: 'conductor2',
    email: 'conductor2@prueba.com',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Mario',
    lastName: 'Conductor',
    username: 'conductor3',
    email: 'conductor3@prueba.com',
    role: RoleName.DRIVER,
  },
];

// Same warehouse for departure and arrival, in Quito.
const WAREHOUSE = {
  name: 'Bodega Quito Centro',
  addressLine1: 'Av. Amazonas N24-03',
  city: 'Quito',
  state: 'Pichincha',
  latitude: -0.1807,
  longitude: -78.4678,
};

const VEHICLES = [
  { plate: 'PBA-1001', name: 'Camión 1', capacity: 400 },
  { plate: 'PBA-1002', name: 'Furgoneta 2', capacity: 350 },
  { plate: 'PBA-1003', name: 'Camioneta 3', capacity: 300 },
];

function assertSafeToRun(): void {
  const host = process.env.POSTGRES_HOST ?? 'localhost';

  if (process.env.NODE_ENV === 'production') {
    throw new Error('Refusing to run with NODE_ENV=production');
  }
  if (!LOCAL_HOSTS.includes(host)) {
    throw new Error(
      `Refusing to run: POSTGRES_HOST is "${host}", not a local database`,
    );
  }
  if (!process.argv.includes('--yes')) {
    throw new Error(
      `This DELETES ALL DATA of "${process.env.POSTGRES_DB}". Run again with --yes to confirm`,
    );
  }
}

function requiredEnv(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

async function createUser(
  manager: EntityManager,
  data: TestUser,
  passwordHash: string,
  roles: Map<RoleName, Role>,
): Promise<User> {
  const role = roles.get(data.role);
  if (!role)
    throw new Error(`Role ${data.role} not found (run the migrations)`);

  const person = await manager.save(
    manager.create(Person, {
      firstName: data.firstName,
      lastName: data.lastName,
      middleName: null,
    }),
  );

  return manager.save(
    manager.create(User, {
      person,
      role,
      username: data.username,
      email: data.email,
      passwordHash,
    }),
  );
}

async function main(): Promise<void> {
  assertSafeToRun();

  const testPassword = requiredEnv('DEV_SEED_PASSWORD');
  const admin: TestUser = {
    firstName: requiredEnv('SEED_FIRST_NAME'),
    lastName: requiredEnv('SEED_LAST_NAME'),
    username: requiredEnv('SEED_USERNAME'),
    email: requiredEnv('SEED_EMAIL').toLowerCase(),
    role: RoleName.ADMIN,
  };

  const testHash = await argon2.hash(testPassword);
  const adminHash = await argon2.hash(requiredEnv('SEED_PASSWORD'));

  await dataSource.initialize();
  try {
    await dataSource.transaction(async (manager) => {
      await manager.query(
        `TRUNCATE TABLE ${TABLES_TO_TRUNCATE.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`,
      );

      const roles = new Map(
        (await manager.find(Role)).map((role) => [role.name, role]),
      );

      await createUser(manager, admin, adminHash, roles);
      await createUser(manager, PLANNER, testHash, roles);
      const drivers: User[] = [];
      for (const driver of DRIVERS) {
        drivers.push(await createUser(manager, driver, testHash, roles));
      }

      const warehouse = await manager.save(
        manager.create(Warehouse, WAREHOUSE),
      );

      for (const [index, vehicle] of VEHICLES.entries()) {
        await manager.save(
          manager.create(Vehicle, {
            ...vehicle,
            departureWarehouseUuid: warehouse.uuid,
            arrivalWarehouseUuid: warehouse.uuid,
            driverUuid: drivers[index].uuid,
          }),
        );
      }
    });

    console.log('Database reset. Created:');
    console.log(`  admin:   ${admin.username} (password from SEED_PASSWORD)`);
    console.log(`  planner: ${PLANNER.username}`);
    console.log(`  drivers: ${DRIVERS.map((d) => d.username).join(', ')}`);
    console.log('  (planner and drivers use DEV_SEED_PASSWORD)');
    console.log(`  warehouse: ${WAREHOUSE.name}`);
    console.log(
      `  vehicles: ${VEHICLES.map((v) => `${v.plate} (${v.capacity} kg)`).join(', ')}`,
    );
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
