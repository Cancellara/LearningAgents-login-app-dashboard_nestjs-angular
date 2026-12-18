import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { z } from 'zod';

const refreshSchema = z.object({
  refreshToken: z.string(),
});

@Public()
@Controller('auth/token')
export class TokensController {
  constructor(private readonly tokenService: TokenService) {}

  @Post('refresh')
  @HttpCode(200)
  refresh(@Body({ schema: refreshSchema }) body: { refreshToken: string }) {
    return this.tokenService.refresh(body.refreshToken);
  }
}
