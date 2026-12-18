import {
    Injectable,
    BadRequestException,
    NotFoundException
} from '@nestjs/common';

import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';

import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { Product } from '../entities/product.entity';

@Injectable()
export class OrdersService {
    constructor(
        private dataSource: DataSource,

        @InjectRepository(Order)
        private orderRepo: Repository<Order>,

        @InjectRepository(Product)
        private productRepo: Repository<Product>
    ) { }

    async findAll() {
        return this.orderRepo.find({
            relations: ['items', 'items.product'],
            order: { createdAt: 'DESC' }
        });
    }

    async create(data: any) {
        if (!data.customerName?.trim()) {
            throw new BadRequestException(
                'Debes ingresar el nombre del cliente'
            );
        }

        if (!Array.isArray(data.items) || data.items.length === 0) {
            throw new BadRequestException(
                'El pedido debe tener productos'
            );
        }

        const discount = Number(data.discount || 0);

        if (!Number.isFinite(discount) || discount < 0) {
            throw new BadRequestException('Descuento inválido');
        }

        const paymentMethod = String(data.paymentMethod || '');

        if (!['EFECTIVO', 'QR', 'TARJETA', 'TRANSFERENCIA'].includes(paymentMethod)) {
            throw new BadRequestException('Método de pago inválido');
        }

        const queryRunner = this.dataSource.createQueryRunner();

        await queryRunner.connect();
        await queryRunner.startTransaction();

        try {
            const items: OrderItem[] = [];
            let subtotal = 0;

            for (const item of data.items) {
                const productId = Number(item.productId);
                const quantity = Number(item.quantity);

                if (!Number.isInteger(productId) || productId <= 0 ||
                    !Number.isInteger(quantity) || quantity <= 0) {
                    throw new BadRequestException('Producto o cantidad inválida');
                }

                const product = await queryRunner.manager.findOne(Product, {
                    where: { id: productId, active: true },
                    lock: { mode: 'pessimistic_write' }
                });

                if (!product) {
                    throw new NotFoundException(
                        `No existe el producto ${productId}`
                    );
                }

                if (product.stock < quantity) {
                    throw new BadRequestException(
                        `Stock insuficiente para ${product.name}`
                    );
                }

                const price = Number(product.price);
                const itemSubtotal = price * quantity;

                product.stock -= quantity;

                await queryRunner.manager.save(product);

                const detail = queryRunner.manager.create(OrderItem, {
                    product,
                    productId: product.id,
                    productName: product.name,
                    quantity,
                    unitPrice: price,
                    subtotal: itemSubtotal
                });

                items.push(detail);
                subtotal += itemSubtotal;
            }

            if (discount > subtotal) {
                throw new BadRequestException(
                    'El descuento no puede superar el subtotal'
                );
            }

            const order = queryRunner.manager.create(Order, {
                customerName: data.customerName.trim(),
                subtotal,
                discount,
                total: subtotal - discount,
                paymentMethod,
                paymentStatus: data.paymentStatus || 'PAGADO',
                status: 'PENDIENTE',
                items
            });

            const saved = await queryRunner.manager.save(order);

            await queryRunner.commitTransaction();

            return saved;

        } catch (error) {
            await queryRunner.rollbackTransaction();
            throw error;

        } finally {
            await queryRunner.release();
        }
    }

    async updateStatus(id: number, status: string) {
        const valid = [
            'PENDIENTE',
            'EN_PREPARACION',
            'LISTO',
            'ENTREGADO',
            'CANCELADO'
        ];

        if (!valid.includes(status)) {
            throw new BadRequestException('Estado inválido');
        }

        const order = await this.orderRepo.findOne({
            where: { id },
            relations: ['items']
        });

        if (!order) {
            throw new NotFoundException('Pedido no encontrado');
        }

        if (order.status === 'CANCELADO') {
            throw new BadRequestException('El pedido ya fue cancelado');
        }

        if (status === 'CANCELADO') {
            await this.dataSource.transaction(async manager => {
                for (const item of order.items) {
                    const product = await manager.findOne(Product, {
                        where: { id: item.productId },
                        lock: { mode: 'pessimistic_write' }
                    });

                    if (product) {
                        product.stock += item.quantity;
                        await manager.save(product);
                    }
                }

                order.status = 'CANCELADO';
                await manager.save(order);
            });

            return { message: 'Pedido cancelado e inventario restaurado' };
        }

        order.status = status;
        return this.orderRepo.save(order);
    }
}