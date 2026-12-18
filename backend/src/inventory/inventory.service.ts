import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { InventoryMovement } from '../entities/inventory-movement.entity';

@Injectable()
export class InventoryService {
  constructor(
    private dataSource: DataSource,
    @InjectRepository(Product) private products: Repository<Product>,
    @InjectRepository(InventoryMovement) private movements: Repository<InventoryMovement>,
  ) {}

  async alerts() {
    const products = await this.products.find({ where: { active: true }, order: { stock: 'ASC', name: 'ASC' } });
    return {
      outOfStock: products.filter(p => Number(p.stock) <= 0),
      lowStock: products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= Number(p.minStock ?? 5)),
      totalAlerts: products.filter(p => Number(p.stock) <= Number(p.minStock ?? 5)).length,
    };
  }

  history() {
    return this.movements.find({ order: { createdAt: 'DESC' }, take: 250 });
  }

  async entry(data: any, userId: number) {
    const productId = Number(data.productId);
    const quantity = Number(data.quantity);
    if (!Number.isInteger(productId) || productId <= 0 || !Number.isInteger(quantity) || quantity <= 0)
      throw new BadRequestException('Selecciona un producto y una cantidad entera mayor a cero');

    return this.dataSource.transaction(async manager => {
      const product = await manager.findOne(Product, { where: { id: productId, active: true }, lock: { mode: 'pessimistic_write' } });
      if (!product) throw new NotFoundException('Producto no encontrado');
      const previousStock = Number(product.stock);
      product.stock = previousStock + quantity;
      await manager.save(product);
      const movement = manager.create(InventoryMovement, {
        productId: product.id, productName: product.name, type: 'ENTRADA',
        quantity, previousStock, newStock: product.stock,
        notes: String(data.notes || '').trim() || null, userId,
      });
      return manager.save(movement);
    });
  }
}
