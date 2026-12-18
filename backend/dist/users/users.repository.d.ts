import type { User } from './user.js';
export declare class UsersRepository {
    private readonly rows;
    create(email: string, name: string, { passwordHash, emailVerified }?: {
        passwordHash?: string | null;
        emailVerified?: boolean;
    }): Promise<User>;
    findById(id: string): Promise<User | null>;
    findByEmail(email: string): Promise<User | null>;
    findCredentials(email: string): Promise<{
        user: User;
        passwordHash: string | null;
    } | null>;
    updatePasswordHash(id: string, passwordHash: string): Promise<void>;
    private findRow;
    private normalize;
    private toUser;
}
