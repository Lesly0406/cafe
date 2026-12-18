import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';

@Entity('inventory_movements')
export class InventoryMovement {
  @PrimaryGeneratedColumn() id: number;
  @Column() productId: number;
  @Column({ length: 100 }) productName: string;
  @Column({ length: 20 }) type: string;
  @Column() quantity: number;
  @Column() previousStock: number;
  @Column() newStock: number;
  @Column({ type: 'text', nullable: true }) notes: string;
  @Column({ nullable: true }) userId: number;
  @CreateDateColumn() createdAt: Date;
}
