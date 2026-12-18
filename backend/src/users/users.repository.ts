import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import type { User } from './user.js';

interface UserRow extends User {
  passwordHash: string | null;
}

/**
 * In-memory user store. Replace with a real database (Prisma, TypeORM, Drizzle…)
 * for production use.
 */
@Injectable()
export class UsersRepository {
  private readonly rows = new Map<string, UserRow>();

  async create(
    email: string,
    name: string,
    { passwordHash = null, emailVerified = false }: { passwordHash?: string | null; emailVerified?: boolean } = {},
  ): Promise<User> {
    const row: UserRow = {
      id: randomUUID(),
      email: this.normalize(email),
      name,
      emailVerified,
      roles: ['user'],
      passwordHash,
    };
    this.rows.set(row.id, row);
    return this.toUser(row);
  }

  async findById(id: string): Promise<User | null> {
    const row = this.rows.get(id);
    return row ? this.toUser(row) : null;
  }

  async findByEmail(email: string): Promise<User | null> {
    const row = this.findRow(email);
    return row ? this.toUser(row) : null;
  }

  /** For password sign-in only. Returns the hash alongside the user. */
  async findCredentials(email: string): Promise<{ user: User; passwordHash: string | null } | null> {
    const row = this.findRow(email);
    return row ? { user: this.toUser(row), passwordHash: row.passwordHash } : null;
  }

  async updatePasswordHash(id: string, passwordHash: string): Promise<void> {
    const row = this.rows.get(id);
    if (row) {
      row.passwordHash = passwordHash;
    }
  }

  private findRow(email: string) {
    const normalized = this.normalize(email);
    return [...this.rows.values()].find((row) => row.email === normalized);
  }

  private normalize(email: string): string {
    return email.trim().normalize('NFC').toLowerCase();
  }

  private toUser({ id, email, name, emailVerified, roles }: UserRow): User {
    return { id, email, name, emailVerified, roles: [...roles] };
  }
}
