// src/modules/emission/constants/emission-factors.constants.ts

import { VehicleType } from '../enums/vehicle-type.enum';

/**
 * Factores de emisión en kgCO2 por tonelada-kilómetro (tkm)
 * Fuente: DEFRA 2023 / GHG Protocol Transport & Logistics
 *
 * Eléctrico: emisiones indirectas (Scope 2) basadas en mix eléctrico EU 2023
 * No se usa 0 para ser auditablemente honesto en reporting ESG
 */
export const EMISSION_FACTORS: Record<VehicleType, number> = {
  [VehicleType.DIESEL]: 0.127,
  [VehicleType.HYBRID]: 0.089,
  [VehicleType.ELECTRIC]: 0.025,
};

/**
 * Límites del factor de eficiencia aceptados por la fórmula GHG Protocol
 * 0.5 = vehículo muy ineficiente | 2.0 = vehículo altamente optimizado
 */
export const EFFICIENCY_FACTOR_LIMITS = {
  MIN: 0.5,
  MAX: 2.0,
} as const;