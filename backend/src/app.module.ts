
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ConfigModule } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';

import { User } from './entities/user.entity';
import { Product } from './entities/product.entity';
import { AccessLog } from './entities/access-log.entity';
import { Order } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';
import { InventoryMovement } from './entities/inventory-movement.entity';

import { AuthController } from './auth/auth.controller';
import { AuthService } from './auth/auth.service';
import { JwtAuthGuard } from './auth/jwt-auth.guard';
import { RolesGuard } from './auth/roles.guard';

import { ProductsController } from './products/products.controller';
import { ProductsService } from './products/products.service';
import { ReportsController } from './reports/reports.controller';
import { LogsController } from './logs/logs.controller';
import { StatsController } from './stats/stats.controller';
import { InventoryController } from './inventory/inventory.controller';
import { InventoryService } from './inventory/inventory.service';
import { PersonnelController } from './personnel/personnel.controller';

import { OrdersModule } from './orders/orders.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),

    JwtModule.register({
      secret: process.env.JWT_SECRET || 'cambia-este-secreto-para-produccion',
      signOptions: { expiresIn: '8h' }
    }),

    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DB_HOST || 'localhost',
      port: Number(process.env.DB_PORT || 5432),
      username: process.env.DB_USER || 'cafe_user',
      password: process.env.DB_PASSWORD || 'cafe_password',
      database: process.env.DB_NAME || 'cafe_control',
      entities: [
        User,
        Product,
        AccessLog,
        Order,
        OrderItem,
        InventoryMovement
      ],
      synchronize: true
    }),

    TypeOrmModule.forFeature([User, Product, AccessLog, Order, OrderItem, InventoryMovement]),

    OrdersModule
  ],

  controllers: [
    AuthController,
    ProductsController,
    ReportsController,
    LogsController,
    StatsController,
    InventoryController,
    PersonnelController
  ],

  providers: [
    AuthService,
    ProductsService,
    JwtAuthGuard,
    RolesGuard,
    InventoryService
  ]
})
export class AppModule { }
