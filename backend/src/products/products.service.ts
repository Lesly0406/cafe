import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
@Injectable()
export class ProductsService {
  constructor(@InjectRepository(Product) private repo: Repository<Product>) {}
  findAll() { return this.repo.find({ where: { active: true }, order: { name: 'ASC' } }); }
  async create(d: any) {
    if (!d.name?.trim() || d.name.trim().length < 2) throw new BadRequestException('Nombre requerido (mínimo 2 caracteres)');
    if (!d.category?.trim()) throw new BadRequestException('Categoría requerida');
    if (!Number.isFinite(Number(d.price)) || Number(d.price) <= 0) throw new BadRequestException('Precio debe ser mayor a cero');
    if (!Number.isInteger(Number(d.stock)) || Number(d.stock) < 0) throw new BadRequestException('Stock inválido');
    const minStock = d.minStock === undefined ? 5 : Number(d.minStock);
    if (!Number.isInteger(minStock) || minStock < 0) throw new BadRequestException('Stock mínimo inválido');
    return this.repo.save(this.repo.create({ ...d, minStock, name: d.name.trim(), active: true }));
  }
  async update(id: number, d: any) {
    const p = await this.repo.findOne({ where: { id, active: true } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    if (d.minStock !== undefined && (!Number.isInteger(Number(d.minStock)) || Number(d.minStock) < 0)) throw new BadRequestException('Stock mínimo inválido');
    Object.assign(p, d); return this.repo.save(p);
  }
  async remove(id: number) {
    const p = await this.repo.findOne({ where: { id, active: true } });
    if (!p) throw new NotFoundException('Producto no encontrado');
    p.active = false; await this.repo.save(p);
    return { message: 'Producto desactivado (eliminación lógica)' };
  }
}
