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
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { Public, TokenService } from '@nestjs/authentication';
import { z } from 'zod';
const refreshSchema = z.object({
    refreshToken: z.string(),
});
let TokensController = class TokensController {
    tokenService;
    constructor(tokenService) {
        this.tokenService = tokenService;
    }
    refresh(body) {
        return this.tokenService.refresh(body.refreshToken);
    }
};
__decorate([
    Post('refresh'),
    HttpCode(200),
    __param(0, Body({ schema: refreshSchema })),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], TokensController.prototype, "refresh", null);
TokensController = __decorate([
    Public(),
    Controller('auth/token'),
    __metadata("design:paramtypes", [TokenService])
], TokensController);
export { TokensController };
//# sourceMappingURL=tokens.controller.js.map