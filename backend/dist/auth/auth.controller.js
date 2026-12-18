var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, ConflictException, Controller, HttpCode, Post, UnauthorizedException } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { signInSchema, signUpSchema } from './auth.schemas.js';
import { CredentialsService } from './credentials.service.js';
import { UsersRepository } from '../users/users.repository.js';
let AuthController = class AuthController {
    credentialsService;
    tokenService;
    usersRepository;
    constructor(credentialsService, tokenService, usersRepository) {
        this.credentialsService = credentialsService;
        this.tokenService = tokenService;
        this.usersRepository = usersRepository;
    }
    async register(body) {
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
    async login(body) {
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
};
__decorate([
    Post('register'),
    __param(0, Body({ schema: signUpSchema })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "register", null);
__decorate([
    Post('login'),
    HttpCode(200),
    __param(0, Body({ schema: signInSchema })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", Promise)
], AuthController.prototype, "login", null);
AuthController = __decorate([
    Public(),
    Controller('auth'),
    __metadata("design:paramtypes", [CredentialsService,
        TokenService,
        UsersRepository])
], AuthController);
export { AuthController };
//# sourceMappingURL=auth.controller.js.map