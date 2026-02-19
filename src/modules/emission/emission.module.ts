// src/modules/emission/emission.module.ts

import { Module } from '@nestjs/common';
import { EmissionController } from './controllers/emission.controller';
import { EmissionService } from './services/emission.service';
import { EmissionCalculatorFactory } from './calculators/emission-calculator.factory';
import { DieselEmissionStrategy } from './calculators/strategies/diesel-emission.strategy';
import { HybridEmissionStrategy } from './calculators/strategies/hybrid-emission.strategy';
import { ElectricEmissionStrategy } from './calculators/strategies/electric-emission.strategy';
import { EmissionInputValidator } from './validators/emission-input.validator';

@Module({
  controllers: [EmissionController],
  providers: [
    EmissionService,
    EmissionCalculatorFactory,
    DieselEmissionStrategy,
    HybridEmissionStrategy,
    ElectricEmissionStrategy,
    EmissionInputValidator,
  ],
})
export class EmissionModule {}
