import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';

@Injectable()
export class IpRestrictionGuard implements CanActivate {
  private readonly allowedIps: string[] = [
    '127.0.0.1', // local
    '::1', // localhost (IPv6)
    '192.168.1.10', // example internal IP
    // Add your office/public IPs here
  ];

  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const clientIp =
      request.headers['x-forwarded-for']?.split(',')[0] ||
      request.connection.remoteAddress;

    if (!this.allowedIps.includes(clientIp)) {
      throw new ForbiddenException(`Access denied for IP: ${clientIp}`);
    }

    return true;
  }
}
