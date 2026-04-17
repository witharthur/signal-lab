import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class ScenarioRunResultDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  status!: string;

  @ApiProperty()
  duration!: number;
}

export class TeapotScenarioResultDto extends ScenarioRunResultDto {
  @ApiProperty()
  signal!: number;

  @ApiProperty()
  message!: string;
}

export class ScenarioRunHistoryItemDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  type!: string;

  @ApiPropertyOptional()
  name!: string | null;

  @ApiProperty()
  status!: string;

  @ApiPropertyOptional()
  duration!: number | null;

  @ApiPropertyOptional()
  error!: string | null;

  @ApiProperty()
  createdAt!: string;
}
