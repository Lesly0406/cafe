import { Controller, Get, UseGuards } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AccessLog } from '../entities/access-log.entity';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { Roles } from '../auth/roles.decorator';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
@ApiTags('Auditoría') @ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller('logs')
export class LogsController {
  constructor(@InjectRepository(AccessLog) private logs: Repository<AccessLog>) {}
  @Get() @UseGuards(RolesGuard) @Roles('ADMIN') all() { return this.logs.find({ order: { createdAt: 'DESC' }, take: 100 }); }
}
