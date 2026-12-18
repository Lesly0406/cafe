import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne
} from 'typeorm';

import { Order } from './order.entity';
import { Product } from './product.entity';

@Entity('order_items')
export class OrderItem {
    @PrimaryGeneratedColumn()
    id: number;

    @ManyToOne(() => Order, order => order.items)
    order: Order;

    @ManyToOne(() => Product)
    product: Product;

    @Column()
    productId: number;

    @Column({ length: 100 })
    productName: string;

    @Column()
    quantity: number;

    @Column('decimal', {
        precision: 10,
        scale: 2
    })
    unitPrice: number;

    @Column('decimal', {
        precision: 10,
        scale: 2
    })
    subtotal: number;
}