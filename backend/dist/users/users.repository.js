var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
let UsersRepository = class UsersRepository {
    rows = new Map();
    async create(email, name, { passwordHash = null, emailVerified = false } = {}) {
        const row = {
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
    async findById(id) {
        const row = this.rows.get(id);
        return row ? this.toUser(row) : null;
    }
    async findByEmail(email) {
        const row = this.findRow(email);
        return row ? this.toUser(row) : null;
    }
    async findCredentials(email) {
        const row = this.findRow(email);
        return row ? { user: this.toUser(row), passwordHash: row.passwordHash } : null;
    }
    async updatePasswordHash(id, passwordHash) {
        const row = this.rows.get(id);
        if (row) {
            row.passwordHash = passwordHash;
        }
    }
    findRow(email) {
        const normalized = this.normalize(email);
        return [...this.rows.values()].find((row) => row.email === normalized);
    }
    normalize(email) {
        return email.trim().normalize('NFC').toLowerCase();
    }
    toUser({ id, email, name, emailVerified, roles }) {
        return { id, email, name, emailVerified, roles: [...roles] };
    }
};
UsersRepository = __decorate([
    Injectable()
], UsersRepository);
export { UsersRepository };
//# sourceMappingURL=users.repository.js.map