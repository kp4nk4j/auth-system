import { Injectable, ForbiddenException } from '@nestjs/common';
import { UsersService } from '../users/users.service';
import * as bcrypt from 'bcrypt';
import { JwtService } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class AuthService {
  private saltRounds: number;
  constructor(
    private usersService: UsersService,
    private jwtService: JwtService,
    private config: ConfigService,
  ) {
    this.saltRounds = parseInt(this.config.get('BCRYPT_SALT_ROUNDS') || '10');
  }

  async signup(email: string, password: string) {
    const hashed = await bcrypt.hash(password, this.saltRounds);
    const user = await this.usersService.create({ email, password: hashed });
    return { id: user.id, email: user.email };
  }

  async validateUser(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) return null;
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return null;
    // return user safe data
    return { id: user.id, email: user.email };
  }

  async getTokens(userId: string, email: string) {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(
        { sub: userId, email },
        {
          secret: this.config.get('JWT_ACCESS_SECRET'),
          expiresIn: this.config.get('JWT_ACCESS_EXPIRES'),
        },
      ),
      this.jwtService.signAsync(
        { sub: userId, email },
        {
          secret: this.config.get('JWT_REFRESH_SECRET'),
          expiresIn: this.config.get('JWT_REFRESH_EXPIRES'),
        },
      ),
    ]);
    return { accessToken, refreshToken };
  }

  async login(email: string, password: string) {
    const user = await this.usersService.findByEmail(email);
    if (!user) throw new ForbiddenException('Invalid credentials');

    const pwdMatches = await bcrypt.compare(password, user.password);
    if (!pwdMatches) throw new ForbiddenException('Invalid credentials');

    const tokens = await this.getTokens(user.id, user.email);

    // hash the refresh token and save
    const hashedRt = await bcrypt.hash(tokens.refreshToken, this.saltRounds);
    await this.usersService.setCurrentRefreshToken(hashedRt, user.id);

    return tokens;
  }

  // Refresh with rotation
  async refresh(userId: string, refreshToken: string) {
    const user = await this.usersService.findById(userId);
    if (!user || !user.hashedRefreshToken)
      throw new ForbiddenException('Access Denied');

    const tokenMatches = await bcrypt.compare(
      refreshToken,
      user.hashedRefreshToken,
    );
    if (!tokenMatches) {
      // Token reuse detected (someone tried to use an old token).
      // Invalidate stored token(s) and force logout.
      await this.usersService.removeRefreshToken(userId);
      throw new ForbiddenException(
        'Refresh token reuse detected. Please login again.',
      );
    }

    // valid -> rotate: issue new tokens & replace hashed refresh token
    const tokens = await this.getTokens(user.id, user.email);
    const newHashedRt = await bcrypt.hash(tokens.refreshToken, this.saltRounds);
    await this.usersService.setCurrentRefreshToken(newHashedRt, user.id);
    return tokens;
  }

  async logout(userId: string) {
    await this.usersService.removeRefreshToken(userId);
  }
}
