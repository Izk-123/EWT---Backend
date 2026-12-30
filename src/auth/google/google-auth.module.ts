import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { GoogleAuthService } from './google-auth.service';

/**
 * Standalone, reusable module. Any other module can `imports: [GoogleAuthModule]`
 * and inject GoogleAuthService to verify Google ID tokens — it has no
 * knowledge of Users, JWTs, or your domain logic.
 */
@Module({
  imports: [ConfigModule],
  providers: [GoogleAuthService],
  exports: [GoogleAuthService],
})
export class GoogleAuthModule {}