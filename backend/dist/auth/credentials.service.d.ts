import { PasswordHasher } from '@nestjs/authentication';
import type { User } from '../users/user.js';
import { UsersRepository } from '../users/users.repository.js';
export declare class CredentialsService {
    private readonly usersRepository;
    private readonly passwordHasher;
    constructor(usersRepository: UsersRepository, passwordHasher: PasswordHasher);
    register(email: string, name: string, password: string): Promise<User>;
    verify(email: string, password: string): Promise<User | null>;
}
