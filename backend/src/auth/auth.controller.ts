import { Body, ConflictException, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { signInSchema, signUpSchema, type SignInDto, type SignUpDto } from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';
import { UsersRepository } from '../users/users.repository.js';

@Public()
@Controller('auth')
export class AuthController {
  constructor(
    private readonly credentialsService: CredentialsService,
    private readonly tokenService: TokenService,
    private readonly usersRepository: UsersRepository,
  ) {}

  @Post('register')
  async register(@Body({ schema: signUpSchema }) body: SignUpDto) {
    const existing = await this.usersRepository.findByEmail(body.email);
    if (existing) {
      throw new ConflictException('Email already registered');
    }
    const user = await this.credentialsService.register(body.email, body.name, body.password);
    const tokens = await this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
    return { user, ...tokens };
  }

  @Post('login')
  @HttpCode(200)
  async login(@Body({ schema: signInSchema }) body: SignInDto) {
    const user = await this.credentialsService.verify(body.email, body.password);
    if (!user) {
      throw new UnauthorizedException('Invalid email or password');
    }
    const tokens = await this.tokenService.issue(user.id, {
      method: 'password',
      claims: { amr: ['pwd'] },
    });
    return { user, ...tokens };
  }
}
