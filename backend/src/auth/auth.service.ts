import { Injectable, UnauthorizedException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { JwtService } from '@nestjs/jwt';
import { User } from '../entities/user.entity';
import { AccessLog } from '../entities/access-log.entity';
import * as bcrypt from 'bcryptjs';
import { randomBytes } from 'crypto';

const attempts = new Map<string, { count: number; until: number }>();
const captchas = new Map<string, { answer: number; expires: number }>();

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User) private users: Repository<User>,
    @InjectRepository(AccessLog) private logs: Repository<AccessLog>,
    private jwt: JwtService
  ) { }

  captcha() {
    const a = Math.floor(Math.random() * 8) + 2, b = Math.floor(Math.random() * 8) + 1;
    const id = randomBytes(12).toString('hex');
    captchas.set(id, { answer: a + b, expires: Date.now() + 5 * 60_000 });
    return { captchaId: id, question: `¿Cuánto es ${a} + ${b}?` };
  }

  async register(data: any) {
    const exists = await this.users.findOne({ where: { email: data.email.toLowerCase() } });
    if (exists) throw new BadRequestException('El correo ya está registrado');
    if (!data.name || data.name.trim().length < 2) throw new BadRequestException('Nombre inválido');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(data.password))
      throw new BadRequestException('La contraseña debe tener 8 caracteres, mayúscula, minúscula, número y símbolo');
    // Bootstrap seguro: la primera cuenta de la instalación es ADMIN.
    // Después, el registro público solo puede crear cuentas CAJERO.
    const role = (await this.users.count()) === 0 ? 'ADMIN' : 'CAJERO';
    const user = this.users.create({
      name: data.name.trim(), email: data.email.toLowerCase(),
      password: await bcrypt.hash(data.password, 12),
      role
    });
    const saved = await this.users.save(user);
    return { id: saved.id, name: saved.name, email: saved.email, role: saved.role };
  }

  async login(data: any, req: any) {
    const key = String(data.email || '').toLowerCase();
    const state = attempts.get(key);
    if (state && state.until > Date.now()) throw new ForbiddenException('Cuenta temporalmente bloqueada. Intenta nuevamente en unos minutos.');
    if (state && state.until <= Date.now()) attempts.delete(key);
    const captcha = captchas.get(data.captchaId);
    if (!captcha || captcha.expires < Date.now() || Number(data.captchaAnswer) !== captcha.answer) {
      captchas.delete(data.captchaId);
      throw new UnauthorizedException('CAPTCHA incorrecto o vencido');
    }
    captchas.delete(data.captchaId);
    const user = await this.users.findOne({ where: { email: key, active: true } });
    const valid = user && await bcrypt.compare(data.password || '', user.password);
    if (!valid) {
      const next = (attempts.get(key)?.count || 0) + 1;
      attempts.set(key, { count: next, until: next >= 3 ? Date.now() + 2 * 60_000 : 0 });
      throw new UnauthorizedException(`Credenciales incorrectas. Intento ${Math.min(next, 3)} de 3`);
    }
    attempts.delete(key);
    const token = await this.jwt.signAsync({ sub: user.id, email: user.email, role: user.role });
    await this.log(user, 'INGRESO', req);
    return { access_token: token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }

  async log(user: User, event: string, req: any) {
    await this.logs.save(this.logs.create({
      userId: user?.id, username: user?.email || 'desconocido',
      ip: req.ip || req.socket?.remoteAddress || 'desconocida',
      event, browser: req.headers?.['user-agent'] || 'desconocido'
    }));
  }

  async logout(userId: number, req: any) {
    const user = await this.users.findOne({ where: { id: userId } });
    if (user) await this.log(user, 'SALIDA', req);
    return { message: 'Sesión cerrada' };
  }

  async forgot(email: string) {
    const user = await this.users.findOne({ where: { email: email.toLowerCase() } });
    if (!user) return { message: 'Si el correo existe, se generó un enlace de recuperación.' };
    const token = randomBytes(24).toString('hex');
    user.resetToken = await bcrypt.hash(token, 10);
    user.resetExpires = new Date(Date.now() + 15 * 60_000);
    await this.users.save(user);
    console.log(`RECUPERACIÓN DE DESARROLLO para ${email}: token=${token} (válido 15 minutos)`);
    return { message: 'Token generado. En desarrollo revisa la terminal del backend.' };
  }

  async reset(data: any) {
    const user = await this.users.findOne({ where: { email: data.email.toLowerCase() } });
    if (!user || !user.resetToken || !user.resetExpires || user.resetExpires < new Date() ||
      !await bcrypt.compare(data.token, user.resetToken)) throw new BadRequestException('Token inválido o vencido');
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/.test(data.password))
      throw new BadRequestException('La nueva contraseña no cumple los requisitos');
    user.password = await bcrypt.hash(data.password, 12);
    user.resetToken = null; user.resetExpires = null;
    await this.users.save(user);
    return { message: 'Contraseña actualizada correctamente' };
  }
}
