import { Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { OAuth2Client, TokenPayload } from 'google-auth-library';

/**
 * Reusable Google ID-token verifier.
 *
 * Verifies tokens produced by Google Identity Services on the frontend
 * (the `credential` returned by the "Sign in with Google" button / One Tap).
 * This service has no dependency on your User entity or business logic —
 * it only knows how to turn a raw ID token into a verified Google profile,
 * so it can be reused anywhere else you need Google auth (mobile app,
 * another service, etc.) without dragging in the rest of the auth module.
 */
@Injectable()
export class GoogleAuthService {
  private readonly logger = new Logger(GoogleAuthService.name);
  private readonly client: OAuth2Client;
  private readonly clientId: string;

  constructor(private readonly configService: ConfigService) {
    const clientId = this.configService.get<string>('GOOGLE_CLIENT_ID');
    if (!clientId) {
      throw new Error('GOOGLE_CLIENT_ID is not defined in environment variables');
    }
    this.clientId = clientId;
    this.client = new OAuth2Client(clientId);
  }

  /**
   * Verifies a Google ID token and returns its decoded payload.
   * Throws UnauthorizedException if the token is invalid, expired,
   * issued for a different client, or the email isn't verified by Google.
   */
  async verifyIdToken(idToken: string): Promise<TokenPayload> {
    if (!idToken) {
      throw new UnauthorizedException('Missing Google credential');
    }

    try {
      const ticket = await this.client.verifyIdToken({
        idToken,
        audience: this.clientId,
      });

      const payload = ticket.getPayload();
      if (!payload) {
        throw new UnauthorizedException('Invalid Google credential');
      }

      if (!payload.email) {
        throw new UnauthorizedException('Google account has no email');
      }

      if (!payload.email_verified) {
        throw new UnauthorizedException('Google email is not verified');
      }

      return payload;
    } catch (error) {
      this.logger.warn(`Google token verification failed: ${error.message}`);
      throw new UnauthorizedException('Invalid or expired Google credential');
    }
  }
}