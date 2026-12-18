var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
import { Injectable } from '@nestjs/common';
import { PasswordHasher } from '@nestjs/authentication';
import { UsersRepository } from '../users/users.repository.js';
let CredentialsService = class CredentialsService {
    usersRepository;
    passwordHasher;
    constructor(usersRepository, passwordHasher) {
        this.usersRepository = usersRepository;
        this.passwordHasher = passwordHasher;
    }
    async register(email, name, password) {
        return this.usersRepository.create(email, name, {
            passwordHash: await this.passwordHasher.hash(password),
        });
    }
    async verify(email, password) {
        const found = await this.usersRepository.findCredentials(email);
        const valid = await this.passwordHasher.verify(password, found?.passwordHash);
        if (!valid || !found?.passwordHash) {
            return null;
        }
        if (this.passwordHasher.needsRehash(found.passwordHash)) {
            await this.usersRepository.updatePasswordHash(found.user.id, await this.passwordHasher.hash(password));
        }
        return found.user;
    }
};
CredentialsService = __decorate([
    Injectable(),
    __metadata("design:paramtypes", [UsersRepository,
        PasswordHasher])
], CredentialsService);
export { CredentialsService };
//# sourceMappingURL=credentials.service.js.map