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
import { beforeEach, describe, expect, it, jest } from '@jest/globals';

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

    // Reset completo de mocks (llamadas + implementaciones) para evitar contaminación
    jest.resetAllMocks();
  });

  // ─── Smoke test ─────────────────────────────────────────────────────────────

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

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
