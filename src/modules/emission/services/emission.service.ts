// src/modules/emission/services/emission.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { EmissionCalculatorFactory } from '../calculators/emission-calculator.factory';
import { EmissionInputValidator } from '../validators/emission-input.validator';
import { CalculateEmissionDto } from '../dto/calculate-emission.dto';
import { EmissionResultDto } from '../dto/emission-result.dto';
import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';
import {
  EmissionCalculationException,
  InvalidVehicleTypeException,
} from '../exceptions';
import { EmissionInput } from '../calculators/strategies/emission-strategy.interface';

@Injectable()
export class EmissionService {
  private readonly logger = new Logger(EmissionService.name);

  constructor(
    private readonly calculatorFactory: EmissionCalculatorFactory,
    private readonly inputValidator: EmissionInputValidator,
  ) {}

  calculate(dto: CalculateEmissionDto): EmissionResultDto {
    if (dto.vehicleType === undefined) {
      throw new InvalidVehicleTypeException(String(dto.vehicleType));
    }

    const input: EmissionInput = {
      distanceKm: dto.distanceKm ?? Number.NaN,
      weightTons: dto.weightTons ?? Number.NaN,
      efficiencyFactor: dto.efficiencyFactor ?? Number.NaN,
    };

    try {
      // 1. Validación de dominio (reglas de negocio)
      this.inputValidator.validate(input);

      // 2. Resolución de estrategia
      const strategy = this.calculatorFactory.getStrategy(dto.vehicleType);

      // 3. Cálculo
      const result = strategy.calculate(input);

      return EmissionResultDto.fromCalculation(result, dto);

    } catch (error) {
      // Re-lanzamos excepciones de dominio: ya están tipadas y controladas
      if (error instanceof BaseDomainException) {
        this.logger.warn(
          `Domain validation failed [${error.errorCode}]: ${error.message}`,
          { context: error.context },
        );
        throw error;
      }

      // Cualquier error no anticipado lo encapsulamos para no exponer internals
      const errorMessage =
        error instanceof Error ? error.message : String(error);

      this.logger.error('Unexpected error during emission calculation', {
        error: errorMessage,
        input,
      });

      throw new EmissionCalculationException(
        'An unexpected error occurred',
        { originalError: errorMessage },
      );
    }
  }
}