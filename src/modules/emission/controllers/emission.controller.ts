// src/modules/emission/controllers/emission.controller.ts

import { Controller, Post, Body, HttpCode, HttpStatus } from '@nestjs/common';
import { EmissionService } from '../services/emission.service';
import { CalculateEmissionDto } from '../dto/calculate-emission.dto';
import { EmissionResultDto } from '../dto/emission-result.dto';

@Controller('emissions')
export class EmissionController {
  constructor(private readonly emissionService: EmissionService) {}

  @Post('calculate')
  @HttpCode(HttpStatus.OK)
  calculate(@Body() dto: CalculateEmissionDto): EmissionResultDto {
    return this.emissionService.calculate(dto);
  }
}