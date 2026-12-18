import { AuthenticationRegistry, JwtBearerProvider, type JwtClaims } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';
export declare class JwtAuth extends JwtBearerProvider<User> {
    private readonly usersRepository;
    constructor(usersRepository: UsersRepository, registry: AuthenticationRegistry);
    validate({ sub }: JwtClaims): Promise<User | null> | null;
}
