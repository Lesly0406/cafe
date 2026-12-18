import { Body, Controller, Delete, Get, Param, ParseIntPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ProductsService } from './products.service';
@ApiTags('Productos') @ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller('products')
export class ProductsController {
  constructor(private service: ProductsService) {}
  @Get() all() { return this.service.findAll(); }
  @Post() @UseGuards(RolesGuard) @Roles('ADMIN') create(@Body() body: any) { return this.service.create(body); }
  @Patch(':id') @UseGuards(RolesGuard) @Roles('ADMIN') update(@Param('id', ParseIntPipe) id: number, @Body() body: any) { return this.service.update(id, body); }
  @Delete(':id') @UseGuards(RolesGuard) @Roles('ADMIN') remove(@Param('id', ParseIntPipe) id: number) { return this.service.remove(id); }
}
