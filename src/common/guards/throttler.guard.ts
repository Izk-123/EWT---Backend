import { Injectable } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';

@Injectable()
export class CustomThrottlerGuard extends ThrottlerGuard {
  protected async getTracker(req: Record<string, any>): Promise<string> {
    // Use IP address as the tracker
    return req.ip || req.connection.remoteAddress;
  }

  protected errorMessage = 'Too many requests. Please try again later.';
}
