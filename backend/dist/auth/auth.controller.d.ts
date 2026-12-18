import { TokenService } from '@nestjs/authentication';
import { type SignInDto, type SignUpDto } from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';
import { UsersRepository } from '../users/users.repository.js';
export declare class AuthController {
    private readonly credentialsService;
    private readonly tokenService;
    private readonly usersRepository;
    constructor(credentialsService: CredentialsService, tokenService: TokenService, usersRepository: UsersRepository);
    register(body: SignUpDto): Promise<{
        refreshToken: string;
        accessToken: string;
        expiresIn: number;
        user: import("../users/user.js").User;
    }>;
    login(body: SignInDto): Promise<{
        refreshToken: string;
        accessToken: string;
        expiresIn: number;
        user: import("../users/user.js").User;
    }>;
}
