# Taller ADA SCHOOL

## Bitacora de prompt con respuesta

### Entrada

Eres un Arquitecto/Developer Senior con experiencia en el sector logistico y de transporte. La empresa donde trabajas busca ser más sostenible, tu objetivo es construir un nuevo microservicio para calcular las emisiones de CO2 basados en variables complejas:
* Tipo de vehículo (Eléctrico, Diésel, Híbrido).
* Peso de la carga (en toneladas).
* Distancia recorrida (en kilómetros).
* Factor de eficiencia del combustible/energía.

Ten en cuenta que la empresa utiliza como stack tecnologico Nest.js para todo el desarrollo Backend. Utiliza buenos principios de programacion (Principios SOLID, limpieza de codigo, DRY)

Para empezar propon la logica del calculo, para esto vamos a seguir los siguientes pasos:
1. Analiza las diferentes formas de calculo para el CO2 y escoge la mejor segun las variables
2. Propón una estructura para el desarrollo del proyecto
3. Haz un resumen de todas las desiciones de  arquitectura tomadas y el fundamentalas

### Salida

# Microservicio de Cálculo de Emisiones CO2 🌱

## Paso 1: Análisis y Selección de Fórmula de Cálculo

### Opciones evaluadas

**Opción A — Fórmula IPCC/DEFRA estándar** (la más extendida en auditorías de carbono):
```
CO2 (kg) = Distancia (km) × Factor de emisión (kgCO2/km)
```
Demasiado simplista, no considera el peso de la carga.

---

**Opción B — Fórmula basada en consumo real de combustible:**
```
CO2 (kg) = Combustible consumido (L) × Factor de emisión del combustible
Combustible consumido = (Distancia × Consumo base × Factor de carga) / Eficiencia
```
Buena, pero acopla la fórmula a combustibles líquidos, dificulta eléctricos.

---

**Opción C — Fórmula GHG Protocol (Transport & Logistics)** ✅ *Seleccionada*

Esta es la metodología estándar internacional del **Greenhouse Gas Protocol**, usada por empresas como DHL, Maersk, y referenciada por la ISO 14083 (2023):

```
CO2 (kg) = D × M × EF × (1 / FE)
```

Donde:
- **D** = Distancia recorrida (km)
- **M** = Masa de la carga (toneladas)
- **EF** = Factor de emisión por tipo de vehículo (kgCO2 / tkm) — tonelada-kilómetro
- **FE** = Factor de eficiencia (adimensional, escala 0.5 – 2.0)

La unidad base **tkm (tonelada-kilómetro)** es el estándar de la industria logística porque normaliza el impacto por unidad de trabajo de transporte real, haciendo las métricas comparables entre flotas heterogéneas.

### Factores de emisión base (EF) por tipo de vehículo

| Tipo de Vehículo | EF base (kgCO2/tkm) | Fuente |
|---|---|---|
| Diésel | 0.127 | DEFRA 2023 / GHG Protocol |
| Híbrido | 0.089 | DEFRA 2023 (reducción ~30%) |
| Eléctrico | 0.025 | Mix eléctrico EU medio 2023 |

> El vehículo eléctrico no tiene emisiones directas (Scope 1 = 0), pero sí emisiones indirectas (Scope 2) por la generación de electricidad, por eso el EF no es cero. Esto es importante para una auditoría honesta.

---

## Paso 2: Estructura del Proyecto

```
co2-calculator/
│
├── src/
│   │
│   ├── modules/
│   │   └── emission/
│   │       ├── controllers/
│   │       │   └── emission.controller.ts       # Capa HTTP, solo recibe y delega
│   │       │
│   │       ├── services/
│   │       │   └── emission.service.ts          # Orquesta el caso de uso
│   │       │
│   │       ├── calculators/                     # 🧠 Núcleo del dominio
│   │       │   ├── strategies/
│   │       │   │   ├── emission-strategy.interface.ts
│   │       │   │   ├── diesel-emission.strategy.ts
│   │       │   │   ├── electric-emission.strategy.ts
│   │       │   │   └── hybrid-emission.strategy.ts
│   │       │   │
│   │       │   ├── emission-calculator.ts       # Contexto del patrón Strategy
│   │       │   └── emission-calculator.factory.ts
│   │       │
│   │       ├── dto/
│   │       │   ├── calculate-emission.dto.ts    # Validación de entrada
│   │       │   └── emission-result.dto.ts       # Contrato de salida
│   │       │
│   │       ├── constants/
│   │       │   └── emission-factors.constants.ts # EF por vehículo, centralizados
│   │       │
│   │       ├── enums/
│   │       │   └── vehicle-type.enum.ts
│   │       │
│   │       └── emission.module.ts
│   │
│   ├── common/
│   │   ├── interceptors/
│   │   │   └── transform.interceptor.ts        # Envelope de respuesta estándar
│   │   ├── filters/
│   │   │   └── http-exception.filter.ts
│   │   └── decorators/
│   │       └── api-response.decorator.ts
│   │
│   ├── config/
│   │   └── app.config.ts                       # Variables de entorno tipadas
│   │
│   └── main.ts
│
├── test/
│   ├── unit/
│   │   ├── strategies/
│   │   └── emission.service.spec.ts
│   └── e2e/
│       └── emission.e2e-spec.ts
│
├── .env.example
├── docker-compose.yml
└── package.json
```

---

## Paso 3: Resumen y Fundamentación de Decisiones de Arquitectura

### 1. Patrón Strategy para los tipos de vehículo

**Decisión:** Cada tipo de vehículo es una estrategia independiente que implementa una interfaz común `IEmissionStrategy`.

**Por qué:** El cálculo para un eléctrico no es igual al de un diésel (distintas unidades de consumo, distintos scopes de emisión). Meter todo en un `if/else` o `switch` viola **OCP** (Open/Closed Principle): cada nuevo tipo de vehículo obligaría a modificar lógica existente. Con Strategy, agregar un vehículo de hidrógeno en el futuro es añadir un archivo nuevo, sin tocar nada existente.

---

### 2. Factory para instanciar la estrategia correcta

**Decisión:** Una `EmissionCalculatorFactory` resuelve qué estrategia instanciar dado el `VehicleType`.

**Por qué:** Centraliza la lógica de selección en un único lugar (**SRP**), y el `EmissionService` nunca necesita saber cómo se construyen las estrategias, solo las usa. Esto facilita también el testing mediante mocks.

---

### 3. Constantes de factores de emisión centralizadas

**Decisión:** Los valores EF viven en `emission-factors.constants.ts`, no en las estrategias.

**Por qué:** Principio **DRY** y trazabilidad. Cuando DEFRA actualice sus tablas en 2024, se modifica un único archivo auditado. Si estuviesen hardcodeados dentro de cada clase, el riesgo de inconsistencias entre estrategias sería alto.

---

### 4. DTOs con validación estricta (class-validator)

**Decisión:** `CalculateEmissionDto` valida tipos, rangos mínimos y máximos de todas las variables de entrada.

**Por qué:** La fórmula GHG Protocol produce resultados absurdos con entradas inválidas (distancia negativa, eficiencia cero generaría división por cero). La validación en la capa de entrada es la primera línea de defensa y sigue el principio de **Fail Fast**.

---

### 5. Módulo `common/` para infraestructura transversal

**Decisión:** Interceptores, filtros y decoradores fuera del módulo de dominio.

**Por qué:** El módulo `emission` no debería saber nada sobre cómo se serializa la respuesta HTTP o cómo se formatean los errores. Separarlo respeta **SRP** y hace que el dominio sea potencialmente reutilizable desde un worker, una CLI o un event consumer sin arrastrar dependencias HTTP.

---

### 6. Arquitectura modular de NestJS (no monolítica interna)

**Decisión:** Todo bajo `EmissionModule` con barrera de módulo clara, preparada para extraerse.

**Por qué:** Si la empresa crece y este microservicio necesita escalar de forma independiente o integrarse con un sistema de reporting ESG, la barrera de módulo permite extraerlo con mínima fricción. El acoplamiento con el resto de la aplicación es solo a través de la interfaz HTTP/event.

---

¿Continuamos con la **implementación del código**? Puedo desarrollar las capas en el siguiente orden:

1. Enums, constantes y la interfaz de Strategy
2. Las tres estrategias de cálculo
3. Factory + Calculator + Service
4. Controller + DTOs con validaciones
5. Tests unitarios de las estrategias y el servicio


### Entrada

Pasemos a realizar la función principal del calculo, recuerda que los controladores no deben tener logica de negocio

### Salida

Vamos a implementar el núcleo del dominio. Empezamos desde las capas más bajas hacia arriba.

## 1. Enum — Tipo de Vehículo

```typescript
// src/modules/emission/enums/vehicle-type.enum.ts

export enum VehicleType {
  DIESEL = 'DIESEL',
  ELECTRIC = 'ELECTRIC',
  HYBRID = 'HYBRID',
}
```

---

## 2. Constantes de Factores de Emisión

```typescript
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
```

---

## 3. Interfaz de la Estrategia

```typescript
// src/modules/emission/calculators/strategies/emission-strategy.interface.ts

export interface EmissionInput {
  distanceKm: number;
  weightTons: number;
  efficiencyFactor: number;
}

export interface EmissionOutput {
  co2Kg: number;
  co2Tons: number;
  tkmConsumed: number;       // toneladas-kilómetro, unidad de trabajo real
  vehicleType: string;
  emissionFactorUsed: number;
}

export interface IEmissionStrategy {
  calculate(input: EmissionInput): EmissionOutput;
  readonly vehicleType: string;
  readonly emissionFactor: number;
}
```

---

## 4. Estrategias por Tipo de Vehículo

La lógica base es compartida, cada estrategia aporta su propio factor de emisión. Evitamos duplicar la fórmula con una clase abstracta.

```typescript
// src/modules/emission/calculators/strategies/base-emission.strategy.ts

import {
  IEmissionStrategy,
  EmissionInput,
  EmissionOutput,
} from './emission-strategy.interface';

export abstract class BaseEmissionStrategy implements IEmissionStrategy {
  abstract readonly vehicleType: string;
  abstract readonly emissionFactor: number;

  calculate(input: EmissionInput): EmissionOutput {
    const { distanceKm, weightTons, efficiencyFactor } = input;

    /**
     * Fórmula GHG Protocol (ISO 14083):
     * CO2 (kg) = D (km) × M (ton) × EF (kgCO2/tkm) × (1 / FE)
     *
     * La división por efficiencyFactor modela que:
     *   - FE > 1: vehículo más eficiente → menos emisiones
     *   - FE < 1: vehículo menos eficiente → más emisiones
     */
    const tkmConsumed = distanceKm * weightTons;
    const co2Kg = tkmConsumed * this.emissionFactor * (1 / efficiencyFactor);
    const co2Tons = co2Kg / 1000;

    return {
      co2Kg: this.round(co2Kg),
      co2Tons: this.round(co2Tons),
      tkmConsumed: this.round(tkmConsumed),
      vehicleType: this.vehicleType,
      emissionFactorUsed: this.emissionFactor,
    };
  }

  private round(value: number, decimals = 4): number {
    return Math.round(value * 10 ** decimals) / 10 ** decimals;
  }
}
```

```typescript
// src/modules/emission/calculators/strategies/diesel-emission.strategy.ts

import { Injectable } from '@nestjs/common';
import { BaseEmissionStrategy } from './base-emission.strategy';
import { EMISSION_FACTORS } from '../../constants/emission-factors.constants';
import { VehicleType } from '../../enums/vehicle-type.enum';

@Injectable()
export class DieselEmissionStrategy extends BaseEmissionStrategy {
  readonly vehicleType = VehicleType.DIESEL;
  readonly emissionFactor = EMISSION_FACTORS[VehicleType.DIESEL];
}
```

```typescript
// src/modules/emission/calculators/strategies/hybrid-emission.strategy.ts

import { Injectable } from '@nestjs/common';
import { BaseEmissionStrategy } from './base-emission.strategy';
import { EMISSION_FACTORS } from '../../constants/emission-factors.constants';
import { VehicleType } from '../../enums/vehicle-type.enum';

@Injectable()
export class HybridEmissionStrategy extends BaseEmissionStrategy {
  readonly vehicleType = VehicleType.HYBRID;
  readonly emissionFactor = EMISSION_FACTORS[VehicleType.HYBRID];
}
```

```typescript
// src/modules/emission/calculators/strategies/electric-emission.strategy.ts

import { Injectable } from '@nestjs/common';
import { BaseEmissionStrategy } from './base-emission.strategy';
import { EMISSION_FACTORS } from '../../constants/emission-factors.constants';
import { VehicleType } from '../../enums/vehicle-type.enum';

@Injectable()
export class ElectricEmissionStrategy extends BaseEmissionStrategy {
  readonly vehicleType = VehicleType.ELECTRIC;
  readonly emissionFactor = EMISSION_FACTORS[VehicleType.ELECTRIC];

  /**
   * Sobreescritura opcional: en el futuro podría inyectarse el mix
   * eléctrico del país del operador para un EF dinámico por región.
   * Por ahora hereda el cálculo base con el factor EU medio.
   */
}
```

---

## 5. Factory — Selección de Estrategia

```typescript
// src/modules/emission/calculators/emission-calculator.factory.ts

import { Injectable, BadRequestException } from '@nestjs/common';
import { VehicleType } from '../enums/vehicle-type.enum';
import { IEmissionStrategy } from './strategies/emission-strategy.interface';
import { DieselEmissionStrategy } from './strategies/diesel-emission.strategy';
import { HybridEmissionStrategy } from './strategies/hybrid-emission.strategy';
import { ElectricEmissionStrategy } from './strategies/electric-emission.strategy';

@Injectable()
export class EmissionCalculatorFactory {
  constructor(
    private readonly dieselStrategy: DieselEmissionStrategy,
    private readonly hybridStrategy: HybridEmissionStrategy,
    private readonly electricStrategy: ElectricEmissionStrategy,
  ) {}

  private readonly strategyMap: Record<VehicleType, IEmissionStrategy> = {
    // La inicialización tardía es necesaria porque las estrategias
    // son inyectadas por NestJS en el constructor
    [VehicleType.DIESEL]: null,
    [VehicleType.HYBRID]: null,
    [VehicleType.ELECTRIC]: null,
  };

  getStrategy(vehicleType: VehicleType): IEmissionStrategy {
    const strategies: Record<VehicleType, IEmissionStrategy> = {
      [VehicleType.DIESEL]: this.dieselStrategy,
      [VehicleType.HYBRID]: this.hybridStrategy,
      [VehicleType.ELECTRIC]: this.electricStrategy,
    };

    const strategy = strategies[vehicleType];

    if (!strategy) {
      throw new BadRequestException(
        `No emission strategy found for vehicle type: ${vehicleType}`,
      );
    }

    return strategy;
  }
}
```

---

## 6. Servicio — Orquestación del Caso de Uso

```typescript
// src/modules/emission/services/emission.service.ts

import { Injectable } from '@nestjs/common';
import { EmissionCalculatorFactory } from '../calculators/emission-calculator.factory';
import { CalculateEmissionDto } from '../dto/calculate-emission.dto';
import { EmissionResultDto } from '../dto/emission-result.dto';

@Injectable()
export class EmissionService {
  constructor(
    private readonly calculatorFactory: EmissionCalculatorFactory,
  ) {}

  calculate(dto: CalculateEmissionDto): EmissionResultDto {
    const strategy = this.calculatorFactory.getStrategy(dto.vehicleType);

    const result = strategy.calculate({
      distanceKm: dto.distanceKm,
      weightTons: dto.weightTons,
      efficiencyFactor: dto.efficiencyFactor,
    });

    return EmissionResultDto.fromCalculation(result, dto);
  }
}
```

---

## 7. DTOs — Entrada y Salida

```typescript
// src/modules/emission/dto/calculate-emission.dto.ts

import { IsEnum, IsNumber, Min, Max } from 'class-validator';
import { VehicleType } from '../enums/vehicle-type.enum';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';

export class CalculateEmissionDto {
  @IsEnum(VehicleType)
  vehicleType: VehicleType;

  @IsNumber()
  @Min(0.001, { message: 'Weight must be greater than 0' })
  weightTons: number;

  @IsNumber()
  @Min(0.1, { message: 'Distance must be greater than 0' })
  distanceKm: number;

  @IsNumber()
  @Min(EFFICIENCY_FACTOR_LIMITS.MIN)
  @Max(EFFICIENCY_FACTOR_LIMITS.MAX)
  efficiencyFactor: number;
}
```

```typescript
// src/modules/emission/dto/emission-result.dto.ts

import { EmissionOutput } from '../calculators/strategies/emission-strategy.interface';
import { CalculateEmissionDto } from './calculate-emission.dto';

export class EmissionResultDto {
  vehicleType: string;
  distanceKm: number;
  weightTons: number;
  efficiencyFactor: number;
  tkmConsumed: number;
  emissionFactorUsed: number;
  co2Kg: number;
  co2Tons: number;
  calculatedAt: string;

  static fromCalculation(
    output: EmissionOutput,
    input: CalculateEmissionDto,
  ): EmissionResultDto {
    const dto = new EmissionResultDto();
    dto.vehicleType = output.vehicleType;
    dto.distanceKm = input.distanceKm;
    dto.weightTons = input.weightTons;
    dto.efficiencyFactor = input.efficiencyFactor;
    dto.tkmConsumed = output.tkmConsumed;
    dto.emissionFactorUsed = output.emissionFactorUsed;
    dto.co2Kg = output.co2Kg;
    dto.co2Tons = output.co2Tons;
    dto.calculatedAt = new Date().toISOString();
    return dto;
  }
}
```

---

## 8. Controlador — Solo delegación, cero lógica

```typescript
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
```

---

## 9. Módulo — Registro de dependencias

```typescript
// src/modules/emission/emission.module.ts

import { Module } from '@nestjs/common';
import { EmissionController } from './controllers/emission.controller';
import { EmissionService } from './services/emission.service';
import { EmissionCalculatorFactory } from './calculators/emission-calculator.factory';
import { DieselEmissionStrategy } from './calculators/strategies/diesel-emission.strategy';
import { HybridEmissionStrategy } from './calculators/strategies/hybrid-emission.strategy';
import { ElectricEmissionStrategy } from './calculators/strategies/electric-emission.strategy';

@Module({
  controllers: [EmissionController],
  providers: [
    EmissionService,
    EmissionCalculatorFactory,
    DieselEmissionStrategy,
    HybridEmissionStrategy,
    ElectricEmissionStrategy,
  ],
})
export class EmissionModule {}
```

---

## Flujo de datos de extremo a extremo

```
POST /emissions/calculate
        │
        ▼
EmissionController        ← solo recibe el DTO y delega
        │
        ▼
EmissionService           ← orquesta: obtiene estrategia y llama calculate()
        │
        ▼
EmissionCalculatorFactory ← resuelve qué estrategia usar según VehicleType
        │
        ▼
[Diesel|Hybrid|Electric]  ← ejecuta la fórmula GHG Protocol
EmissionStrategy
        │
        ▼
EmissionResultDto         ← construye y devuelve el resultado tipado
```

---

¿Continuamos con los **tests unitarios** de las estrategias y el servicio, o prefieres que añadamos primero el **interceptor de respuesta estándar** y el **manejo global de errores**?

### Entrada

Ahora tengamos en cuenta las excepciones que pueda haber y creemos las propias para mejorar la calidad del codigo y evitar mas errores

### Salida

# Manejo de Excepciones Personalizado

## 1. Excepciones de Dominio

Primero definimos la excepción base del dominio, de la cual heredarán todas las demás. Esto nos permite capturarlas de forma genérica en el filtro.

```typescript
// src/common/exceptions/base-domain.exception.ts

export abstract class BaseDomainException extends Error {
  abstract readonly errorCode: string;
  abstract readonly statusCode: number;

  constructor(
    message: string,
    public readonly context?: Record<string, unknown>,
  ) {
    super(message);
    this.name = this.constructor.name;

    /**
     * Necesario en TypeScript al extender clases nativas como Error.
     * Sin esto, instanceof no funciona correctamente en ES5 targets.
     */
    Object.setPrototypeOf(this, new.target.prototype);
  }
}
```

---

Ahora las excepciones específicas del módulo de emisiones, cada una con su código semántico y contexto:

```typescript
// src/modules/emission/exceptions/invalid-vehicle-type.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidVehicleTypeException extends BaseDomainException {
  readonly errorCode = 'EMISSION_001';
  readonly statusCode = 400;

  constructor(vehicleType: string) {
    super(
      `Vehicle type "${vehicleType}" is not supported for emission calculation`,
      { vehicleType, supportedTypes: ['DIESEL', 'HYBRID', 'ELECTRIC'] },
    );
  }
}
```

```typescript
// src/modules/emission/exceptions/invalid-efficiency-factor.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';

export class InvalidEfficiencyFactorException extends BaseDomainException {
  readonly errorCode = 'EMISSION_002';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Efficiency factor ${value} is out of the valid range`,
      {
        received: value,
        min: EFFICIENCY_FACTOR_LIMITS.MIN,
        max: EFFICIENCY_FACTOR_LIMITS.MAX,
      },
    );
  }
}
```

```typescript
// src/modules/emission/exceptions/invalid-distance.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidDistanceException extends BaseDomainException {
  readonly errorCode = 'EMISSION_003';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Distance value ${value} km is not valid. Must be a positive number`,
      { received: value, unit: 'km' },
    );
  }
}
```

```typescript
// src/modules/emission/exceptions/invalid-weight.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

export class InvalidWeightException extends BaseDomainException {
  readonly errorCode = 'EMISSION_004';
  readonly statusCode = 400;

  constructor(value: number) {
    super(
      `Weight value ${value} tons is not valid. Must be a positive number`,
      { received: value, unit: 'tons' },
    );
  }
}
```

```typescript
// src/modules/emission/exceptions/emission-calculation.exception.ts

import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';

/**
 * Excepción de último recurso: algo salió mal durante el cálculo
 * por una razón no anticipada. Evita exponer stack traces al cliente.
 */
export class EmissionCalculationException extends BaseDomainException {
  readonly errorCode = 'EMISSION_005';
  readonly statusCode = 500;

  constructor(reason: string, context?: Record<string, unknown>) {
    super(`Emission calculation failed: ${reason}`, context);
  }
}
```

---

## 2. Barrel de Excepciones

```typescript
// src/modules/emission/exceptions/index.ts

export * from './invalid-vehicle-type.exception';
export * from './invalid-efficiency-factor.exception';
export * from './invalid-distance.exception';
export * from './invalid-weight.exception';
export * from './emission-calculation.exception';
```

---

## 3. Validación de Dominio — Guard de Inputs

Separamos la validación de dominio del DTO (que valida estructura HTTP) para no mezclar responsabilidades. El DTO valida que el dato llegue bien formado, el guard valida que tenga sentido para el negocio.

```typescript
// src/modules/emission/validators/emission-input.validator.ts

import { Injectable } from '@nestjs/common';
import {
  InvalidDistanceException,
  InvalidWeightException,
  InvalidEfficiencyFactorException,
} from '../exceptions';
import { EFFICIENCY_FACTOR_LIMITS } from '../constants/emission-factors.constants';
import { EmissionInput } from '../calculators/strategies/emission-strategy.interface';

@Injectable()
export class EmissionInputValidator {
  validate(input: EmissionInput): void {
    this.validateDistance(input.distanceKm);
    this.validateWeight(input.weightTons);
    this.validateEfficiencyFactor(input.efficiencyFactor);
  }

  private validateDistance(value: number): void {
    if (!Number.isFinite(value) || value <= 0) {
      throw new InvalidDistanceException(value);
    }
  }

  private validateWeight(value: number): void {
    if (!Number.isFinite(value) || value <= 0) {
      throw new InvalidWeightException(value);
    }
  }

  private validateEfficiencyFactor(value: number): void {
    const { MIN, MAX } = EFFICIENCY_FACTOR_LIMITS;
    if (!Number.isFinite(value) || value < MIN || value > MAX) {
      throw new InvalidEfficiencyFactorException(value);
    }
  }
}
```

---

## 4. Actualización de la Factory con Excepción Propia

Reemplazamos el `BadRequestException` genérico de NestJS por nuestra excepción de dominio:

```typescript
// src/modules/emission/calculators/emission-calculator.factory.ts

import { Injectable } from '@nestjs/common';
import { VehicleType } from '../enums/vehicle-type.enum';
import { IEmissionStrategy } from './strategies/emission-strategy.interface';
import { DieselEmissionStrategy } from './strategies/diesel-emission.strategy';
import { HybridEmissionStrategy } from './strategies/hybrid-emission.strategy';
import { ElectricEmissionStrategy } from './strategies/electric-emission.strategy';
import { InvalidVehicleTypeException } from '../exceptions';

@Injectable()
export class EmissionCalculatorFactory {
  constructor(
    private readonly dieselStrategy: DieselEmissionStrategy,
    private readonly hybridStrategy: HybridEmissionStrategy,
    private readonly electricStrategy: ElectricEmissionStrategy,
  ) {}

  getStrategy(vehicleType: VehicleType): IEmissionStrategy {
    const strategies: Record<VehicleType, IEmissionStrategy> = {
      [VehicleType.DIESEL]: this.dieselStrategy,
      [VehicleType.HYBRID]: this.hybridStrategy,
      [VehicleType.ELECTRIC]: this.electricStrategy,
    };

    const strategy = strategies[vehicleType];

    if (!strategy) {
      throw new InvalidVehicleTypeException(vehicleType);
    }

    return strategy;
  }
}
```

---

## 5. Actualización del Servicio con Try/Catch Tipado

```typescript
// src/modules/emission/services/emission.service.ts

import { Injectable, Logger } from '@nestjs/common';
import { EmissionCalculatorFactory } from '../calculators/emission-calculator.factory';
import { EmissionInputValidator } from '../validators/emission-input.validator';
import { CalculateEmissionDto } from '../dto/calculate-emission.dto';
import { EmissionResultDto } from '../dto/emission-result.dto';
import { BaseDomainException } from '../../../common/exceptions/base-domain.exception';
import { EmissionCalculationException } from '../exceptions';

@Injectable()
export class EmissionService {
  private readonly logger = new Logger(EmissionService.name);

  constructor(
    private readonly calculatorFactory: EmissionCalculatorFactory,
    private readonly inputValidator: EmissionInputValidator,
  ) {}

  calculate(dto: CalculateEmissionDto): EmissionResultDto {
    const input = {
      distanceKm: dto.distanceKm,
      weightTons: dto.weightTons,
      efficiencyFactor: dto.efficiencyFactor,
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
      this.logger.error('Unexpected error during emission calculation', {
        error: error.message,
        input,
      });

      throw new EmissionCalculationException(
        'An unexpected error occurred',
        { originalError: error.message },
      );
    }
  }
}
```

---

## 6. Filtro Global de Excepciones

Este es el punto central donde todas las excepciones se transforman en respuestas HTTP consistentes:

```typescript
// src/common/filters/domain-exception.filter.ts

import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';
import { BaseDomainException } from '../exceptions/base-domain.exception';

interface ErrorResponse {
  statusCode: number;
  errorCode: string;
  message: string;
  context?: Record<string, unknown>;
  path: string;
  timestamp: string;
}

@Catch()
export class DomainExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(DomainExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const errorResponse = this.buildErrorResponse(exception, request.url);

    this.logger.error(
      `[${errorResponse.errorCode}] ${errorResponse.message}`,
      { path: request.url, statusCode: errorResponse.statusCode },
    );

    response.status(errorResponse.statusCode).json(errorResponse);
  }

  private buildErrorResponse(
    exception: unknown,
    path: string,
  ): ErrorResponse {
    const timestamp = new Date().toISOString();

    // Excepciones de dominio propias
    if (exception instanceof BaseDomainException) {
      return {
        statusCode: exception.statusCode,
        errorCode: exception.errorCode,
        message: exception.message,
        context: exception.context,
        path,
        timestamp,
      };
    }

    // Excepciones nativas de NestJS (ValidationPipe, Guards, etc.)
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const exceptionResponse = exception.getResponse();
      const message =
        typeof exceptionResponse === 'object' && 'message' in exceptionResponse
          ? (exceptionResponse as any).message
          : exception.message;

      return {
        statusCode: status,
        errorCode: `HTTP_${status}`,
        message: Array.isArray(message) ? message.join(', ') : message,
        path,
        timestamp,
      };
    }

    // Errores no controlados — nunca exponemos el stack al cliente
    return {
      statusCode: 500,
      errorCode: 'INTERNAL_ERROR',
      message: 'An unexpected internal error occurred',
      path,
      timestamp,
    };
  }
}
```

---

## 7. Registro del Filtro Global en main.ts

```typescript
// src/main.ts

import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { DomainExceptionFilter } from './common/filters/domain-exception.filter';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // ValidationPipe para class-validator en los DTOs
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,             // Elimina propiedades no decoradas
      forbidNonWhitelisted: true,  // Lanza error si llegan propiedades extra
      transform: true,             // Convierte tipos automáticamente
    }),
  );

  // Filtro global: captura todas las excepciones en un único punto
  app.useGlobalFilters(new DomainExceptionFilter());

  await app.listen(3000);
}

bootstrap();
```

---

## 8. Respuestas de Error — Ejemplos reales

**Tipo de vehículo inválido `EMISSION_001`:**
```json
{
  "statusCode": 400,
  "errorCode": "EMISSION_001",
  "message": "Vehicle type \"GAS\" is not supported for emission calculation",
  "context": {
    "vehicleType": "GAS",
    "supportedTypes": ["DIESEL", "HYBRID", "ELECTRIC"]
  },
  "path": "/emissions/calculate",
  "timestamp": "2024-03-15T10:23:45.123Z"
}
```

**Factor de eficiencia fuera de rango `EMISSION_002`:**
```json
{
  "statusCode": 400,
  "errorCode": "EMISSION_002",
  "message": "Efficiency factor 3.5 is out of the valid range",
  "context": {
    "received": 3.5,
    "min": 0.5,
    "max": 2.0
  },
  "path": "/emissions/calculate",
  "timestamp": "2024-03-15T10:23:45.123Z"
}
```

---

## Arquitectura del manejo de errores

```
Request inválida
      │
      ▼
ValidationPipe (class-validator)    ← Errores de estructura/tipo del DTO
      │
      ▼
EmissionInputValidator              ← Errores de reglas de negocio
      │
      ▼
EmissionCalculatorFactory           ← VehicleType no soportado
      │
      ▼
BaseEmissionStrategy.calculate()    ← Errores de cálculo no anticipados
      │
      ▼
EmissionService (try/catch)         ← Clasifica: dominio vs inesperado
      │
      ▼
DomainExceptionFilter               ← Transforma TODO a respuesta HTTP uniforme
```

Cada capa solo lanza excepciones de su responsabilidad, y el filtro es el único que sabe cómo serializarlas. ¿Continuamos con los **tests unitarios** de las excepciones y el flujo completo?

### Entrada

Ahora vamos a generar las pruebas unitarias del servicio, para esto ten en cuenta de cubrir los casos borde como: 
distancia cero
carga negativa
tipos de vehículos no soportados


### Salida

# Tests Unitarios — EmissionService

## 1. Setup y Mocks Base

```typescript
// test/unit/emission/emission.service.spec.ts

import { Test, TestingModule } from '@nestjs/testing';
import { EmissionService } from '../../../src/modules/emission/services/emission.service';
import { EmissionCalculatorFactory } from '../../../src/modules/emission/calculators/emission-calculator.factory';
import { EmissionInputValidator } from '../../../src/modules/emission/validators/emission-input.validator';
import { CalculateEmissionDto } from '../../../src/modules/emission/dto/calculate-emission.dto';
import { VehicleType } from '../../../src/modules/emission/enums/vehicle-type.enum';
import {
  InvalidVehicleTypeException,
  InvalidDistanceException,
  InvalidWeightException,
  InvalidEfficiencyFactorException,
  EmissionCalculationException,
} from '../../../src/modules/emission/exceptions';
import { EmissionOutput } from '../../../src/modules/emission/calculators/strategies/emission-strategy.interface';

// ─── Factories de datos de prueba ────────────────────────────────────────────

const buildValidDto = (overrides?: Partial<CalculateEmissionDto>): CalculateEmissionDto => ({
  vehicleType: VehicleType.DIESEL,
  distanceKm: 100,
  weightTons: 5,
  efficiencyFactor: 1.0,
  ...overrides,
});

const buildMockEmissionOutput = (overrides?: Partial<EmissionOutput>): EmissionOutput => ({
  co2Kg: 63.5,
  co2Tons: 0.0635,
  tkmConsumed: 500,
  vehicleType: VehicleType.DIESEL,
  emissionFactorUsed: 0.127,
  ...overrides,
});

// ─── Mocks de dependencias ────────────────────────────────────────────────────

const mockStrategy = {
  calculate: jest.fn(),
  vehicleType: VehicleType.DIESEL,
  emissionFactor: 0.127,
};

const mockFactory = {
  getStrategy: jest.fn(),
};

const mockValidator = {
  validate: jest.fn(),
};
```

---

## 2. Suite Principal

```typescript
describe('EmissionService', () => {
  let service: EmissionService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        EmissionService,
        { provide: EmissionCalculatorFactory, useValue: mockFactory },
        { provide: EmissionInputValidator, useValue: mockValidator },
      ],
    }).compile();

    service = module.get<EmissionService>(EmissionService);

    // Reset de todos los mocks antes de cada test para evitar contaminación
    jest.clearAllMocks();
  });

  // ─── Smoke test ─────────────────────────────────────────────────────────────

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
```

---

## 3. Casos Exitosos ✅

```typescript
  describe('calculate() — happy path', () => {
    it('should return a valid EmissionResultDto for a DIESEL vehicle', () => {
      const dto = buildValidDto();
      const mockOutput = buildMockEmissionOutput();

      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockReturnValue(mockOutput);

      const result = service.calculate(dto);

      expect(result.co2Kg).toBe(mockOutput.co2Kg);
      expect(result.co2Tons).toBe(mockOutput.co2Tons);
      expect(result.tkmConsumed).toBe(mockOutput.tkmConsumed);
      expect(result.vehicleType).toBe(VehicleType.DIESEL);
      expect(result.emissionFactorUsed).toBe(0.127);
      expect(result.calculatedAt).toBeDefined();
    });

    it('should return lower CO2 for ELECTRIC than DIESEL with same inputs', () => {
      const dieselOutput = buildMockEmissionOutput({ co2Kg: 63.5, vehicleType: VehicleType.DIESEL });
      const electricOutput = buildMockEmissionOutput({ co2Kg: 12.5, vehicleType: VehicleType.ELECTRIC });

      // Primera llamada: DIESEL
      mockFactory.getStrategy.mockReturnValueOnce(mockStrategy);
      mockStrategy.calculate.mockReturnValueOnce(dieselOutput);
      const dieselResult = service.calculate(buildValidDto({ vehicleType: VehicleType.DIESEL }));

      // Segunda llamada: ELECTRIC
      mockFactory.getStrategy.mockReturnValueOnce({ ...mockStrategy, vehicleType: VehicleType.ELECTRIC });
      mockStrategy.calculate.mockReturnValueOnce(electricOutput);
      const electricResult = service.calculate(buildValidDto({ vehicleType: VehicleType.ELECTRIC }));

      expect(electricResult.co2Kg).toBeLessThan(dieselResult.co2Kg);
    });

    it('should pass correct input object to the strategy', () => {
      const dto = buildValidDto({ distanceKm: 250, weightTons: 10, efficiencyFactor: 1.5 });

      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockReturnValue(buildMockEmissionOutput());

      service.calculate(dto);

      expect(mockStrategy.calculate).toHaveBeenCalledWith({
        distanceKm: 250,
        weightTons: 10,
        efficiencyFactor: 1.5,
      });
    });

    it('should include timestamp in ISO format on the result', () => {
      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockReturnValue(buildMockEmissionOutput());

      const result = service.calculate(buildValidDto());
      const isoRegex = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/;

      expect(result.calculatedAt).toMatch(isoRegex);
    });

    it('should call validator before calling the factory', () => {
      const callOrder: string[] = [];

      mockValidator.validate.mockImplementation(() => callOrder.push('validator'));
      mockFactory.getStrategy.mockImplementation(() => {
        callOrder.push('factory');
        return mockStrategy;
      });
      mockStrategy.calculate.mockReturnValue(buildMockEmissionOutput());

      service.calculate(buildValidDto());

      expect(callOrder).toEqual(['validator', 'factory']);
    });
  });
```

---

## 4. Casos Borde — Distancia ⚠️

```typescript
  describe('calculate() — invalid distance', () => {
    it('should throw InvalidDistanceException when distance is zero', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidDistanceException(0);
      });

      expect(() => service.calculate(buildValidDto({ distanceKm: 0 }))).toThrow(
        InvalidDistanceException,
      );
    });

    it('should throw InvalidDistanceException when distance is negative', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidDistanceException(-50);
      });

      expect(() => service.calculate(buildValidDto({ distanceKm: -50 }))).toThrow(
        InvalidDistanceException,
      );
    });

    it('should throw InvalidDistanceException when distance is Infinity', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidDistanceException(Infinity);
      });

      expect(() => service.calculate(buildValidDto({ distanceKm: Infinity }))).toThrow(
        InvalidDistanceException,
      );
    });

    it('should throw InvalidDistanceException when distance is NaN', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidDistanceException(NaN);
      });

      expect(() => service.calculate(buildValidDto({ distanceKm: NaN }))).toThrow(
        InvalidDistanceException,
      );
    });

    it('should include the correct errorCode EMISSION_003', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidDistanceException(0);
      });

      try {
        service.calculate(buildValidDto({ distanceKm: 0 }));
        fail('Expected InvalidDistanceException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InvalidDistanceException);
        expect((error as InvalidDistanceException).errorCode).toBe('EMISSION_003');
        expect((error as InvalidDistanceException).context).toMatchObject({
          received: 0,
          unit: 'km',
        });
      }
    });
  });
```

---

## 5. Casos Borde — Peso de Carga ⚠️

```typescript
  describe('calculate() — invalid weight', () => {
    it('should throw InvalidWeightException when weight is zero', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidWeightException(0);
      });

      expect(() => service.calculate(buildValidDto({ weightTons: 0 }))).toThrow(
        InvalidWeightException,
      );
    });

    it('should throw InvalidWeightException when weight is negative', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidWeightException(-10);
      });

      expect(() => service.calculate(buildValidDto({ weightTons: -10 }))).toThrow(
        InvalidWeightException,
      );
    });

    it('should include the correct errorCode EMISSION_004', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidWeightException(-10);
      });

      try {
        service.calculate(buildValidDto({ weightTons: -10 }));
        fail('Expected InvalidWeightException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InvalidWeightException);
        expect((error as InvalidWeightException).errorCode).toBe('EMISSION_004');
        expect((error as InvalidWeightException).context).toMatchObject({
          received: -10,
          unit: 'tons',
        });
      }
    });
  });
```

---

## 6. Casos Borde — Tipo de Vehículo No Soportado ⚠️

```typescript
  describe('calculate() — unsupported vehicle type', () => {
    it('should throw InvalidVehicleTypeException for an unknown vehicle type', () => {
      mockFactory.getStrategy.mockImplementation(() => {
        throw new InvalidVehicleTypeException('GAS');
      });

      expect(() =>
        service.calculate(buildValidDto({ vehicleType: 'GAS' as VehicleType })),
      ).toThrow(InvalidVehicleTypeException);
    });

    it('should include the correct errorCode EMISSION_001', () => {
      mockFactory.getStrategy.mockImplementation(() => {
        throw new InvalidVehicleTypeException('HYDROGEN');
      });

      try {
        service.calculate(buildValidDto({ vehicleType: 'HYDROGEN' as VehicleType }));
        fail('Expected InvalidVehicleTypeException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InvalidVehicleTypeException);
        expect((error as InvalidVehicleTypeException).errorCode).toBe('EMISSION_001');
        expect((error as InvalidVehicleTypeException).context).toMatchObject({
          vehicleType: 'HYDROGEN',
          supportedTypes: ['DIESEL', 'HYBRID', 'ELECTRIC'],
        });
      }
    });

    it('should not call strategy.calculate() if vehicle type is invalid', () => {
      mockFactory.getStrategy.mockImplementation(() => {
        throw new InvalidVehicleTypeException('GAS');
      });

      try {
        service.calculate(buildValidDto({ vehicleType: 'GAS' as VehicleType }));
      } catch {
        // esperado
      }

      expect(mockStrategy.calculate).not.toHaveBeenCalled();
    });
  });
```

---

## 7. Casos Borde — Factor de Eficiencia ⚠️

```typescript
  describe('calculate() — invalid efficiency factor', () => {
    it('should throw InvalidEfficiencyFactorException when factor is below minimum (0.5)', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidEfficiencyFactorException(0.1);
      });

      expect(() => service.calculate(buildValidDto({ efficiencyFactor: 0.1 }))).toThrow(
        InvalidEfficiencyFactorException,
      );
    });

    it('should throw InvalidEfficiencyFactorException when factor exceeds maximum (2.0)', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidEfficiencyFactorException(5.0);
      });

      expect(() => service.calculate(buildValidDto({ efficiencyFactor: 5.0 }))).toThrow(
        InvalidEfficiencyFactorException,
      );
    });

    it('should include the correct errorCode EMISSION_002 with range context', () => {
      mockValidator.validate.mockImplementation(() => {
        throw new InvalidEfficiencyFactorException(0.1);
      });

      try {
        service.calculate(buildValidDto({ efficiencyFactor: 0.1 }));
        fail('Expected InvalidEfficiencyFactorException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(InvalidEfficiencyFactorException);
        expect((error as InvalidEfficiencyFactorException).errorCode).toBe('EMISSION_002');
        expect((error as InvalidEfficiencyFactorException).context).toMatchObject({
          received: 0.1,
          min: 0.5,
          max: 2.0,
        });
      }
    });
  });
```

---

## 8. Errores No Anticipados — EmissionCalculationException ⚠️

```typescript
  describe('calculate() — unexpected errors', () => {
    it('should wrap unknown errors into EmissionCalculationException', () => {
      mockValidator.validate.mockReturnValue(undefined);
      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockImplementation(() => {
        throw new Error('Memory overflow in calculation engine');
      });

      expect(() => service.calculate(buildValidDto())).toThrow(
        EmissionCalculationException,
      );
    });

    it('should include the correct errorCode EMISSION_005', () => {
      mockValidator.validate.mockReturnValue(undefined);
      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockImplementation(() => {
        throw new Error('Unexpected internal failure');
      });

      try {
        service.calculate(buildValidDto());
        fail('Expected EmissionCalculationException to be thrown');
      } catch (error) {
        expect(error).toBeInstanceOf(EmissionCalculationException);
        expect((error as EmissionCalculationException).errorCode).toBe('EMISSION_005');
        expect((error as EmissionCalculationException).statusCode).toBe(500);
      }
    });

    it('should not expose internal error details in the exception message', () => {
      const internalMessage = 'DB connection lost at 0x000F';

      mockValidator.validate.mockReturnValue(undefined);
      mockFactory.getStrategy.mockReturnValue(mockStrategy);
      mockStrategy.calculate.mockImplementation(() => {
        throw new Error(internalMessage);
      });

      try {
        service.calculate(buildValidDto());
        fail('Expected EmissionCalculationException to be thrown');
      } catch (error) {
        // El mensaje público no debe exponer detalles internos
        expect((error as EmissionCalculationException).message).not.toContain(internalMessage);
        // Pero sí quedan registrados en el contexto para debugging
        expect((error as EmissionCalculationException).context).toMatchObject({
          originalError: internalMessage,
        });
      }
    });
  });
});
```

---

## 9. Resumen de Cobertura

```
EmissionService
│
├── ✅ Happy Path
│   ├── Resultado correcto para DIESEL
│   ├── Eléctrico emite menos que Diésel
│   ├── Input propagado correctamente a la estrategia
│   ├── Timestamp en formato ISO
│   └── Orden de ejecución: validator → factory → strategy
│
├── ⚠️  Distancia inválida         [EMISSION_003]
│   ├── Distancia = 0
│   ├── Distancia negativa
│   ├── Distancia = Infinity
│   └── Distancia = NaN
│
├── ⚠️  Peso inválido              [EMISSION_004]
│   ├── Peso = 0
│   └── Peso negativo
│
├── ⚠️  Tipo de vehículo inválido  [EMISSION_001]
│   ├── Tipo desconocido lanza excepción
│   ├── Contexto incluye tipos soportados
│   └── Strategy.calculate() no se invoca
│
├── ⚠️  Factor de eficiencia       [EMISSION_002]
│   ├── Factor < 0.5
│   └── Factor > 2.0
│
└── ⚠️  Errores no anticipados     [EMISSION_005]
    ├── Error desconocido se encapsula
    ├── ErrorCode correcto (500)
    └── Detalles internos no expuestos al cliente
```

¿Continuamos con los **tests del validador y las estrategias** o pasamos al **test e2e del controlador**?

### Entrada

Revisa el codigo y dame un analisis critico acerca la funcionalidad y rendimiento del codigo

### Salida

## Análisis Crítico del Código

### Lo que está bien hecho

La arquitectura general es sólida: hay separación de responsabilidades clara, el patrón Strategy está bien implementado, las excepciones de dominio son tipadas y el filtro global centraliza el manejo de errores. Es código limpio y legible.

---

### Problemas funcionales

**1. Doble validación redundante e inconsistente**

El DTO ya valida con `class-validator` (`@IsNumber`, `@Min`, `@Max`, etc.), y luego `EmissionInputValidator` vuelve a validar las mismas reglas. Esto no solo es redundante sino peligroso: si los límites cambian en las constantes, el DTO podría quedar desincronizado. El `EmissionInputValidator` debería eliminarse o reemplazar completamente al DTO como capa de validación, no coexistir con él.

**2. Los campos del DTO son opcionales cuando no deberían serlo**

```typescript
vehicleType?: VehicleType;
weightTons?: number;
distanceKm?: number;
efficiencyFactor?: number;
```

Todos los campos tienen `?`, lo que significa que TypeScript los trata como `undefined` aunque `class-validator` los rechace en runtime. Esto fuerza al servicio a hacer `?? Number.NaN` como parche, que es un antipatrón. Deberían ser campos requeridos (`!` o sin modificador).

**3. Chequeo defensivo innecesario en el servicio**

```typescript
if (dto.vehicleType === undefined) {
  throw new InvalidVehicleTypeException(String(dto.vehicleType));
}
```

Si `ValidationPipe` está activo globalmente con `@IsEnum`, este caso nunca ocurre en producción. Esta guardia solo añade ruido y, peor aún, lanza `InvalidVehicleTypeException("undefined")` que es un mensaje confuso.

**4. `EmissionCalculatorFactory.getStrategy` tiene una rama muerta**

```typescript
const strategy = strategies[vehicleType];
if (!strategy) {
  throw new InvalidVehicleTypeException(vehicleType);
}
```

Dado que `vehicleType` está tipado como `VehicleType` y el Record cubre todos los valores del enum, esta rama nunca se ejecuta. Si en el futuro se añade un valor al enum sin actualizar el Record, TypeScript lo detectaría en compilación. La guardia en runtime es falsa seguridad.

**5. Propagación silenciosa del `context` en `EmissionResultDto`**

`fromCalculation` copia `distanceKm`, `weightTons` y `efficiencyFactor` directamente del DTO de entrada hacia la respuesta. Si en algún momento el DTO contiene datos sensibles adicionales (por extensión futura), se expondrían automáticamente. Es mejor mapear explícitamente solo lo necesario.

---

### Problemas de rendimiento

**6. Recreación del objeto `strategies` en cada llamada**

```typescript
getStrategy(vehicleType: VehicleType): IEmissionStrategy {
  const strategies: Record<VehicleType, IEmissionStrategy> = {
    [VehicleType.DIESEL]: this.dieselStrategy,
    ...
  };
```

Este objeto se construye en cada invocación del método. Dado que las estrategias son singletons inyectados, el Record debería inicializarse una sola vez en el constructor o como propiedad de clase.

```typescript
// Mejor
private readonly strategies: Record<VehicleType, IEmissionStrategy>;

constructor(...) {
  this.strategies = {
    [VehicleType.DIESEL]: dieselStrategy,
    ...
  };
}
```

**7. `new Date().toISOString()` se llama dos veces por request**

Una en `EmissionResultDto.fromCalculation` y potencialmente otra en el filtro de errores. Es trivial, pero en un endpoint de alto volumen es un detalle a considerar.

---

### Problemas de diseño

**8. `EmissionResultDto.fromCalculation` es un método estático en un DTO**

Los DTOs deberían ser estructuras de datos pasivas. La lógica de mapeo/construcción debería vivir en un mapper dedicado (`EmissionMapper`) o en el propio servicio. Mezclar responsabilidades en el DTO acopla la capa de presentación con la lógica de transformación.

**9. Archivos vacíos registrados en el proyecto**

`emission-calculator.ts`, `transform.interceptor.ts`, `http-exception.filter.ts`, `api-response.decorator.ts` y `app.config.ts` están vacíos. Generan ruido en el repositorio y sugieren trabajo incompleto. Si son placeholders, deberían al menos tener un comentario `// TODO` o no existir hasta que se necesiten.

**10. El `Logger` en el servicio logea dos veces el mismo error**

El `logger.warn` dentro del catch para `BaseDomainException` duplica lo que ya hace `DomainExceptionFilter`. El filtro global ya loguea con `logger.error`. Tener dos puntos de log para el mismo evento dificulta el análisis de trazas.

---

### Resumen de prioridades

| Prioridad | Problema |
|-----------|----------|
| Alta | Campos opcionales en DTO + doble validación redundante |
| Alta | Recreación del Record de estrategias en cada llamada |
| Media | Chequeo `undefined` innecesario en el servicio |
| Media | Doble logging del mismo error |
| Baja | Método estático de mapeo en el DTO |
| Baja | Archivos vacíos en el repositorio |


## Reflexión

El uso de LLMs en el diseño e implementación de un microservicio de cálculo de emisiones de CO₂ ofrece ventajas claras como la aceleración en la generación de arquitectura base, propuestas de patrones de diseño, documentación técnica y exploración comparativa de modelos matemáticos, lo que reduce el tiempo de análisis inicial y mejora la productividad del equipo. Sin embargo, también implica riesgos relevantes: los modelos pueden sugerir fórmulas simplificadas o factores de emisión desactualizados, introducir supuestos no explícitos o generar código aparentemente correcto pero conceptualmente impreciso, lo que en un contexto de sostenibilidad y reportes ESG podría afectar la credibilidad regulatoria de la empresa. Por ello, los LLMs deben utilizarse como herramienta de apoyo para ideación y estructuración, pero siempre bajo validación experta, revisión técnica y contraste con estándares oficiales del sector logístico y ambiental.