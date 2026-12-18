import { Body, Controller, Get, Patch, Post, Param, ParseIntPipe, UseGuards, BadRequestException, NotFoundException } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';
import { User } from '../entities/user.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';

@ApiTags('Personal')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('personnel')
export class PersonnelController {
  constructor(@InjectRepository(User) private users: Repository<User>) {}

  @Get()
  async all() {
    const rows = await this.users.find({ order: { createdAt: 'DESC' } });
    return rows.map(({ password, resetToken, resetExpires, ...u }) => u);
  }

  @Post()
  async create(@Body() body: any) {
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim().toLowerCase();
    if (name.length < 2) throw new BadRequestException('Nombre inválido');
    if (!/^\S+@\S+\.\S+$/.test(email)) throw new BadRequestException('Correo inválido');
    if (await this.users.findOne({ where: { email } })) throw new BadRequestException('El correo ya está registrado');
    const temporaryPassword = String(body.password || randomBytes(6).toString('base64url') + 'A1!');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(temporaryPassword))
      throw new BadRequestException('La contraseña debe tener 8 caracteres, mayúscula, minúscula, número y símbolo');
    const saved = await this.users.save(this.users.create({
      name, email, role: 'CAJERO', active: true,
      password: await bcrypt.hash(temporaryPassword, 12),
    }));
    return { id: saved.id, name: saved.name, email: saved.email, role: saved.role, active: saved.active, temporaryPassword };
  }

  @Patch(':id/status')
  async status(@Param('id', ParseIntPipe) id: number, @Body() body: any) {
    const user = await this.users.findOne({ where: { id } });
    if (!user) throw new NotFoundException('Personal no encontrado');
    if (user.role === 'ADMIN') throw new BadRequestException('No se puede desactivar un administrador desde este módulo');
    user.active = Boolean(body.active);
    await this.users.save(user);
    return { id: user.id, active: user.active, message: user.active ? 'Cajero habilitado' : 'Cajero desactivado' };
  }
}
