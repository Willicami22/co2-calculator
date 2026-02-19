// src/modules/emission/dto/calculate-emission.dto.ts

import { IsEnum, IsNumber, Min, Max } from 'class-validator';
import { VehicleType } from '../enums/vehicle-type.enum';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';

export class CalculateEmissionDto {
  @IsEnum(VehicleType)
  vehicleType?: VehicleType;

  @IsNumber()
  @Min(0.001, { message: 'Weight must be greater than 0' })
  weightTons?: number;

  @IsNumber()
  @Min(0.1, { message: 'Distance must be greater than 0' })
  distanceKm?: number;

  @IsNumber()
  @Min(EFFICIENCY_FACTOR_LIMITS.MIN)
  @Max(EFFICIENCY_FACTOR_LIMITS.MAX)
  efficiencyFactor?: number;
}