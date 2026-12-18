import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
@Entity('users')
export class User {
  @PrimaryGeneratedColumn() id: number;
  @Column({ unique: true }) email: string;
  @Column() name: string;
  @Column() password: string;
  @Column({ default: 'CAJERO' }) role: string;
  @Column({ default: true }) active: boolean;
  @Column({ nullable: true }) resetToken: string;
  @Column({ type: 'timestamptz', nullable: true }) resetExpires: Date;
  @CreateDateColumn() createdAt: Date;
}
