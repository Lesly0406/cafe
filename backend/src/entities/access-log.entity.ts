import { Entity, PrimaryGeneratedColumn, Column, CreateDateColumn } from 'typeorm';
@Entity('access_logs')
export class AccessLog {
  @PrimaryGeneratedColumn() id: number;
  @Column({ nullable: true }) userId: number;
  @Column() username: string;
  @Column() ip: string;
  @Column() event: string;
  @Column({ nullable: true }) browser: string;
  @CreateDateColumn() createdAt: Date;
}
