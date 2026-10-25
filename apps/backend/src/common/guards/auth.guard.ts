import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { PrismaService } from '../../prisma.service';
import { verifySession } from '../security/session.util';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly prisma: PrismaService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const sessionId = request.cookies?.['session_id'];

    if (!sessionId) {
      throw new UnauthorizedException('Authentication session required');
    }

    try {
      const decodedPayload = verifySession(sessionId);

      if (!decodedPayload?.userId) {
        throw new UnauthorizedException('Invalid authentication session');
      }

      const user = await this.prisma.user.findUnique({
        where: { id: decodedPayload.userId },
      });

      if (!user || !user.isActive) {
        throw new UnauthorizedException('User account is inactive or deleted');
      }

      // Attach authenticated user to request context
      request.user = user;
      return true;
    } catch (err: any) {
      throw new UnauthorizedException(err.message || 'Session expired or invalid token');
    }
  }
}
