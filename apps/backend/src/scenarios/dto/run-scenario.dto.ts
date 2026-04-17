import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export enum ScenarioType {
  SUCCESS = 'success',
  VALIDATION_ERROR = 'validation_error',
  SYSTEM_ERROR = 'system_error',
  SLOW_REQUEST = 'slow_request',
  TEAPOT = 'teapot',
}

export class RunScenarioDto {
  @ApiProperty({
    enum: ScenarioType,
    description: 'Scenario type to execute',
  })
  @IsEnum(ScenarioType)
  type!: ScenarioType;

  @ApiPropertyOptional({
    description: 'Optional human-readable label for the run',
    maxLength: 80,
  })
  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;
}
