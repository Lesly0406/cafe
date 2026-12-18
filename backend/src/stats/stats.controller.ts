import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@ApiTags('Estadísticas') @ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller('stats')
export class StatsController {
  constructor(
    @InjectRepository(Product) private products: Repository<Product>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(OrderItem) private items: Repository<OrderItem>,
  ) {}

  @Get() async get() {
    const products = await this.products.find({ where: { active: true } });
    const groups: Record<string, number> = {};
    products.forEach(p => groups[p.category] = (groups[p.category] || 0) + 1);
    const sales = await this.orders.find({ where: [{ status: 'ENTREGADO' }, { status: 'PENDIENTE' }, { status: 'EN_PREPARACION' }, { status: 'LISTO' }] });
    const totalRevenue = sales.reduce((sum, o) => sum + Number(o.total), 0);
    const byDayMap: Record<string, { date: string; total: number; orders: number }> = {};
    sales.forEach(o => {
      const date = new Date(o.createdAt).toLocaleDateString('sv-SE');
      byDayMap[date] ||= { date, total: 0, orders: 0 };
      byDayMap[date].total += Number(o.total);
      byDayMap[date].orders += 1;
    });
    const allDays = Object.values(byDayMap).sort((a,b) => a.date.localeCompare(b.date));
    const byDay = allDays.slice(-14);
    const itemRows = await this.items.createQueryBuilder('item')
      .innerJoin('item.order', 'ord')
      .select('item.productName', 'name')
      .addSelect('SUM(item.quantity)', 'quantity')
      .addSelect('SUM(item.subtotal)', 'revenue')
      .where('ord.status != :cancelled', { cancelled: 'CANCELADO' })
      .groupBy('item.productName').orderBy('SUM(item.quantity)', 'DESC').limit(8).getRawMany();
    const bestProduct = itemRows[0] || null;
    const bestDay = [...allDays].sort((a,b) => b.total-a.total)[0] || null;
    return {
      totalProducts: products.length,
      lowStock: products.filter(p => Number(p.stock) > 0 && Number(p.stock) <= Number(p.minStock ?? 5)).length,
      outOfStock: products.filter(p => Number(p.stock) <= 0).length,
      byCategory: Object.entries(groups).map(([category, total]) => ({ category, total })),
      totalRevenue, totalOrders: sales.length,
      averageTicket: sales.length ? totalRevenue / sales.length : 0,
      bestDay, bestProduct, topProducts: itemRows,
      byDay,
    };
  }
}
