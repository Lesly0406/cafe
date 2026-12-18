import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    OneToMany
} from 'typeorm';

import { OrderItem } from './order-item.entity';

@Entity('orders')
export class Order {
    @PrimaryGeneratedColumn()
    id: number;

    @Column({ length: 100 })
    customerName: string;

    @Column('decimal', { precision: 10, scale: 2 })
    subtotal: number;

    @Column('decimal', { precision: 10, scale: 2, default: 0 })
    discount: number;

    @Column('decimal', { precision: 10, scale: 2 })
    total: number;

    @Column({ length: 30 })
    paymentMethod: string;

    @Column({
        length: 30,
        default: 'PENDIENTE'
    })
    paymentStatus: string;

    @Column({
        length: 30,
        default: 'PENDIENTE'
    })
    status: string;

    @OneToMany(() => OrderItem, item => item.order, {
        cascade: true
    })
    items: OrderItem[];

    @CreateDateColumn()
    createdAt: Date;
}