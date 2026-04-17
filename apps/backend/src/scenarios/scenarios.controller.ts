import {
  DefaultValuePipe,
  Get,
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  ParseIntPipe,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { RunScenarioDto } from './dto/run-scenario.dto';
import {
  ScenarioRunHistoryItemDto,
  ScenarioRunResultDto,
  TeapotScenarioResultDto,
} from './dto/scenario-response.dto';
import { ScenariosService } from './scenarios.service';

@ApiTags('scenarios')
@Controller('api/scenarios')
export class ScenariosController {
  constructor(private readonly scenariosService: ScenariosService) {}

  @Post('run')
  @HttpCode(HttpStatus.OK)
  @ApiOkResponse({
    type: ScenarioRunResultDto,
  })
  @ApiBadRequestResponse({
    description: 'Scenario validation failed',
  })
  @ApiResponse({
    status: 418,
    description: 'Bonus teapot scenario',
    type: TeapotScenarioResultDto,
  })
  runScenario(@Body() dto: RunScenarioDto) {
    return this.scenariosService.runScenario(dto);
  }

  @Get('runs')
  @ApiQuery({
    name: 'limit',
    required: false,
    example: 20,
  })
  @ApiOkResponse({
    type: ScenarioRunHistoryItemDto,
    isArray: true,
  })
  getRecentRuns(
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
  ) {
    return this.scenariosService.getRecentRuns(limit);
  }
}
