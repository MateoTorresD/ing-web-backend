import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { CurrentUser } from '../auth/decorators/current-user.decorator';
import { Roles } from '../auth/decorators/roles.decorator';
import type { AuthenticatedUser } from '../auth/interfaces/authenticated-user.interface';
import { Paginated } from '../common/interfaces/paginated.interface';
import { RoleName } from '../roles/enums/role-name.enum';
import { CreatePlanDto } from './dto/create-plan.dto';
import { MyRouteQueryDto } from './dto/my-route-query.dto';
import { ListPlansQueryDto } from './dto/list-plans-query.dto';
import {
  MyRouteResponse,
  PlanDetailResponse,
  PlanSummaryResponse,
} from './interfaces/plan-response.interface';
import { PlansService } from './plans.service';

@Roles(RoleName.ADMIN, RoleName.PLANNER)
@Controller('plans')
export class PlansController {
  constructor(private readonly plansService: PlansService) {}

  /** 202: the plan is accepted and calculated in the background. */
  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  create(
    @Body() dto: CreatePlanDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PlanSummaryResponse> {
    return this.plansService.create(dto, user.uuid);
  }

  @Get()
  findAll(
    @Query() query: ListPlansQueryDto,
  ): Promise<Paginated<PlanSummaryResponse>> {
    return this.plansService.findAll(query);
  }

  /** Declared before ':uuid' so "my-route" is not read as a uuid. */
  @Get('my-route')
  @Roles(RoleName.DRIVER)
  findMyRoute(
    @Query() query: MyRouteQueryDto,
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<MyRouteResponse> {
    return this.plansService.findMyRoute(user.uuid, query.deliveryDate);
  }

  @Get(':uuid')
  findOne(
    @Param('uuid', ParseUUIDPipe) uuid: string,
  ): Promise<PlanDetailResponse> {
    return this.plansService.findOne(uuid);
  }
}
