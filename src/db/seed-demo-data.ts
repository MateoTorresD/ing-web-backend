/**
 * Adds demo data (planners, drivers, warehouses and vehicles in Quito).
 * It only ADDS: every record that already exists (same username, warehouse
 * name or plate) is skipped, so it is safe to run several times and against
 * a database that already has real data. It never deletes anything.
 *
 * Usage:  DEV_SEED_PASSWORD='...' npm run db:seed-demo
 *
 * The admin is NOT created here (the application creates it from SEED_*).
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

const MIN_PASSWORD_LENGTH = 8;

interface DemoUser {
  firstName: string;
  lastName: string;
  username: string;
  role: RoleName;
}

const USERS: DemoUser[] = [
  {
    firstName: 'Paula',
    lastName: 'Planificadora',
    username: 'planificador1',
    role: RoleName.PLANNER,
  },
  {
    firstName: 'Pedro',
    lastName: 'Planificador',
    username: 'planificador2',
    role: RoleName.PLANNER,
  },
  {
    firstName: 'Carlos',
    lastName: 'Andrade',
    username: 'conductor1',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Diana',
    lastName: 'Cevallos',
    username: 'conductor2',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Mario',
    lastName: 'Paredes',
    username: 'conductor3',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Lucía',
    lastName: 'Salazar',
    username: 'conductor4',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Jorge',
    lastName: 'Molina',
    username: 'conductor5',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Sofía',
    lastName: 'Játiva',
    username: 'conductor6',
    role: RoleName.DRIVER,
  },
  {
    firstName: 'Andrés',
    lastName: 'Proaño',
    username: 'conductor7',
    role: RoleName.DRIVER,
  },
];

interface DemoWarehouse {
  name: string;
  addressLine1: string;
  latitude: number;
  longitude: number;
}

// All in Quito. Coordinates are approximate (enough for route tests).
const WAREHOUSES: DemoWarehouse[] = [
  {
    name: 'Bodega Centro Histórico',
    addressLine1: 'Av. Pichincha y Av. Guayaquil',
    latitude: -0.2202,
    longitude: -78.5123,
  },
  {
    name: 'Bodega La Mariscal',
    addressLine1: 'Av. 6 de Diciembre y Av. Patria',
    latitude: -0.2005,
    longitude: -78.4915,
  },
  {
    name: 'Bodega La Carolina',
    addressLine1: 'Av. Amazonas y Av. Naciones Unidas',
    latitude: -0.1807,
    longitude: -78.484,
  },
  {
    name: 'Bodega Iñaquito',
    addressLine1: 'Av. República del Salvador y Suecia',
    latitude: -0.177,
    longitude: -78.479,
  },
  {
    name: 'Bodega Cumbayá',
    addressLine1: 'Av. Interoceánica y Av. Oswaldo Guayasamín',
    latitude: -0.2005,
    longitude: -78.431,
  },
  {
    name: 'Bodega Tumbaco',
    addressLine1: 'Av. Interoceánica y Av. Pampite',
    latitude: -0.212,
    longitude: -78.401,
  },
  {
    name: 'Bodega Carcelén',
    addressLine1: 'Av. Eloy Alfaro y Av. Simón Bolívar',
    latitude: -0.0985,
    longitude: -78.47,
  },
  {
    name: 'Bodega Calderón',
    addressLine1: 'Av. Giovanni Calles y Av. Capitán Geovanny Calles',
    latitude: -0.101,
    longitude: -78.42,
  },
  {
    name: 'Bodega Quitumbe',
    addressLine1: 'Av. Quitumbe Ñan y Av. Cóndor Ñan',
    latitude: -0.29,
    longitude: -78.54,
  },
  {
    name: 'Bodega Solanda',
    addressLine1: 'Av. Solanda y Av. Mariscal Sucre',
    latitude: -0.25,
    longitude: -78.53,
  },
  {
    name: 'Bodega Chillogallo',
    addressLine1: 'Av. Mariscal Sucre y Av. Morán Valverde',
    latitude: -0.3,
    longitude: -78.56,
  },
  {
    name: 'Bodega Conocoto',
    addressLine1: 'Av. General Enríquez y Av. Ilaló',
    latitude: -0.28,
    longitude: -78.48,
  },
  {
    name: 'Bodega San Rafael',
    addressLine1: 'Av. General Rumiñahui y Av. Ilaló',
    latitude: -0.31,
    longitude: -78.46,
  },
  {
    name: 'Bodega El Condado',
    addressLine1: 'Av. Occidental y Av. La Prensa',
    latitude: -0.1,
    longitude: -78.49,
  },
  {
    name: 'Bodega Cotocollao',
    addressLine1: 'Av. De la Prensa y Av. Diego de Vásquez',
    latitude: -0.11,
    longitude: -78.495,
  },
];

interface DemoVehicle {
  plate: string;
  name: string;
  capacity: number;
  /** Warehouse names (same warehouse = the vehicle returns where it left). */
  departure: string;
  arrival: string;
  driver: string;
}

const VEHICLES: DemoVehicle[] = [
  {
    plate: 'PBA-2001',
    name: 'Camión 1',
    capacity: 600,
    departure: 'Bodega La Carolina',
    arrival: 'Bodega La Carolina',
    driver: 'conductor1',
  },
  {
    plate: 'PBA-2002',
    name: 'Camión 2',
    capacity: 500,
    departure: 'Bodega Centro Histórico',
    arrival: 'Bodega Centro Histórico',
    driver: 'conductor2',
  },
  {
    plate: 'PBA-2003',
    name: 'Furgoneta 3',
    capacity: 400,
    departure: 'Bodega Quitumbe',
    arrival: 'Bodega Quitumbe',
    driver: 'conductor3',
  },
  {
    plate: 'PBA-2004',
    name: 'Furgoneta 4',
    capacity: 350,
    departure: 'Bodega Cumbayá',
    arrival: 'Bodega Cumbayá',
    driver: 'conductor4',
  },
  {
    plate: 'PBA-2005',
    name: 'Camioneta 5',
    capacity: 300,
    departure: 'Bodega Carcelén',
    arrival: 'Bodega Carcelén',
    driver: 'conductor5',
  },
  {
    plate: 'PBA-2006',
    name: 'Camioneta 6',
    capacity: 250,
    departure: 'Bodega La Mariscal',
    arrival: 'Bodega La Carolina',
    driver: 'conductor6',
  },
  {
    plate: 'PBA-2007',
    name: 'Camioneta 7',
    capacity: 250,
    departure: 'Bodega Solanda',
    arrival: 'Bodega Chillogallo',
    driver: 'conductor7',
  },
];

const counters = { created: 0, skipped: 0 };
const report: string[] = [];

function track(kind: string, label: string, created: boolean): void {
  counters[created ? 'created' : 'skipped']++;
  report.push(
    `  ${created ? 'created' : 'skipped (exists)'}  ${kind}: ${label}`,
  );
}

async function ensureUser(
  manager: EntityManager,
  data: DemoUser,
  passwordHash: string,
  roles: Map<RoleName, Role>,
): Promise<User> {
  const existing = await manager.findOneBy(User, { username: data.username });
  if (existing) {
    track('user', data.username, false);
    return existing;
  }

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
  const user = await manager.save(
    manager.create(User, {
      person,
      role,
      username: data.username,
      email: `${data.username}@prueba.com`,
      passwordHash,
    }),
  );
  track('user', data.username, true);
  return user;
}

async function ensureWarehouse(
  manager: EntityManager,
  data: DemoWarehouse,
): Promise<Warehouse> {
  const existing = await manager.findOneBy(Warehouse, { name: data.name });
  if (existing) {
    track('warehouse', data.name, false);
    return existing;
  }

  const warehouse = await manager.save(
    manager.create(Warehouse, { ...data, city: 'Quito', state: 'Pichincha' }),
  );
  track('warehouse', data.name, true);
  return warehouse;
}

async function main(): Promise<void> {
  const password = process.env.DEV_SEED_PASSWORD;
  if (!password || password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `DEV_SEED_PASSWORD is required (at least ${MIN_PASSWORD_LENGTH} characters)`,
    );
  }
  const passwordHash = await argon2.hash(password);

  await dataSource.initialize();
  try {
    console.log(
      `Adding demo data to "${process.env.POSTGRES_DB}" on ${process.env.POSTGRES_HOST ?? 'localhost'}`,
    );

    await dataSource.transaction(async (manager) => {
      const roles = new Map(
        (await manager.find(Role)).map((role) => [role.name, role]),
      );

      const users = new Map<string, User>();
      for (const data of USERS) {
        users.set(
          data.username,
          await ensureUser(manager, data, passwordHash, roles),
        );
      }

      const warehouses = new Map<string, Warehouse>();
      for (const data of WAREHOUSES) {
        warehouses.set(data.name, await ensureWarehouse(manager, data));
      }

      for (const data of VEHICLES) {
        if (await manager.existsBy(Vehicle, { plate: data.plate })) {
          track('vehicle', data.plate, false);
          continue;
        }

        const departure = warehouses.get(data.departure);
        const arrival = warehouses.get(data.arrival);
        const driver = users.get(data.driver);
        if (!departure || !arrival || !driver) {
          throw new Error(`Incomplete demo data for vehicle ${data.plate}`);
        }

        // A driver can only have one vehicle: skip if he is already assigned.
        const driverIsTaken = await manager.existsBy(Vehicle, {
          driverUuid: driver.uuid,
        });

        await manager.save(
          manager.create(Vehicle, {
            plate: data.plate,
            name: data.name,
            capacity: data.capacity,
            departureWarehouseUuid: departure.uuid,
            arrivalWarehouseUuid: arrival.uuid,
            driverUuid: driverIsTaken ? null : driver.uuid,
          }),
        );
        track('vehicle', data.plate, true);
      }
    });

    console.log(report.join('\n'));
    console.log(
      `Done: ${counters.created} created, ${counters.skipped} already existed.`,
    );
    console.log('Planners and drivers use DEV_SEED_PASSWORD.');
  } finally {
    await dataSource.destroy();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
