import { TokenService } from '@nestjs/authentication';
export declare class TokensController {
    private readonly tokenService;
    constructor(tokenService: TokenService);
    refresh(body: {
        refreshToken: string;
    }): Promise<import("@nestjs/authentication").TokenPair>;
}
