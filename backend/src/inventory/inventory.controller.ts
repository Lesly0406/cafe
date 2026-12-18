import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { InventoryService } from './inventory.service';

@ApiTags('Inventario')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('inventory')
export class InventoryController {
  constructor(private service: InventoryService) {}
  @Get('alerts') alerts() { return this.service.alerts(); }
  @Get('movements') history() { return this.service.history(); }
  @Post('entries')
  @UseGuards(RolesGuard)
  @Roles('ADMIN')
  entry(@Body() body: any, @Req() req: any) { return this.service.entry(body, req.user.userId); }
}
