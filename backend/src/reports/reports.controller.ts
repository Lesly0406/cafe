import { Controller, Get, Res, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Product } from '../entities/product.entity';
import { Order } from '../entities/order.entity';
import { OrderItem } from '../entities/order-item.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import PDFDocument = require('pdfkit');

@ApiTags('Reportes') @ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller('reports')
export class ReportsController {
  constructor(
    @InjectRepository(Product) private products: Repository<Product>,
    @InjectRepository(Order) private orders: Repository<Order>,
    @InjectRepository(OrderItem) private items: Repository<OrderItem>,
  ) { }

  @Get('products.pdf') async productsPdf(@Res() res: any) {
    const rows = await this.products.find({ where: { active: true }, order: { name: 'ASC' } });
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=reporte-productos.pdf');
    const doc = new PDFDocument({ margin: 45 });
    doc.pipe(res);
    doc.fontSize(20).text('CaféControl', { align: 'center' });
    doc.moveDown().fontSize(15).text('Reporte de inventario');
    doc.moveDown().fontSize(9).text(`Generado: ${new Date().toLocaleString('es-BO')}`);
    doc.moveDown();
    rows.forEach((p, i) => doc.fontSize(10).text(`${i + 1}. ${p.name} | ${p.category} | Bs ${Number(p.price).toFixed(2)} | Stock: ${p.stock} | Mínimo: ${p.minStock} | ${p.stock <= 0 ? 'AGOTADO' : p.stock <= p.minStock ? 'STOCK BAJO' : 'DISPONIBLE'}`));
    doc.end();
  }

  @Get('sales.pdf') async salesPdf(@Res() res: any) {
    const orders = await this.orders.find({
      where: [
        { status: 'PENDIENTE' }, { status: 'EN_PREPARACION' }, { status: 'LISTO' }, { status: 'ENTREGADO' }
      ], relations: ['items'], order: { createdAt: 'DESC' }
    });
    const items = await this.items.createQueryBuilder('item')
      .innerJoin('item.order', 'ord')
      .select('item.productName', 'name')
      .addSelect('SUM(item.quantity)', 'quantity')
      .addSelect('SUM(item.subtotal)', 'revenue')
      .where('ord.status != :cancelled', { cancelled: 'CANCELADO' })
      .groupBy('item.productName').orderBy('SUM(item.quantity)', 'DESC').getRawMany();
    const revenue = orders.reduce((sum, order) => sum + Number(order.total), 0);
    const byDay: Record<string, { total: number; count: number }> = {};
    orders.forEach(order => {
      const day = new Date(order.createdAt).toLocaleDateString('es-BO');
      byDay[day] ||= { total: 0, count: 0 };
      byDay[day].total += Number(order.total);
      byDay[day].count += 1;
    });
    const bestDay = Object.entries(byDay).sort((a, b) => b[1].total - a[1].total)[0];
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', 'attachment; filename=reporte-ventas.pdf');
    const doc = new PDFDocument({ margin: 45 });
    doc.pipe(res);
    doc.fontSize(20).text('CaféControl', { align: 'center' });
    doc.moveDown().fontSize(15).text('Reporte de ventas');
    doc.moveDown().fontSize(9).text(`Generado: ${new Date().toLocaleString('es-BO')}`);
    doc.moveDown().fontSize(11).text(`Ventas registradas: ${orders.length}`);
    doc.text(`Ingresos acumulados: Bs ${revenue.toFixed(2)}`);
    doc.text(`Ticket promedio: Bs ${(orders.length ? revenue / orders.length : 0).toFixed(2)}`);
    doc.text(`Día con mayores ingresos: ${bestDay ? `${bestDay[0]} (Bs ${bestDay[1].total.toFixed(2)})` : 'Sin ventas'}`);
    doc.moveDown().fontSize(13).text('Productos más vendidos');
    items.slice(0, 15).forEach((item, i) => doc.fontSize(10).text(`${i + 1}. ${item.name} | Unidades: ${item.quantity} | Ventas: Bs ${Number(item.revenue).toFixed(2)}`));
    doc.moveDown().fontSize(13).text('Detalle de pedidos');
    orders.slice(0, 100).forEach(o => doc.fontSize(9).text(`#${o.id} | ${new Date(o.createdAt).toLocaleString('es-BO')} | ${o.customerName} | ${o.status} | Bs ${Number(o.total).toFixed(2)}`));
    doc.end();
  }
}
