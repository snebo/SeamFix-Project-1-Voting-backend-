import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { PollService } from './poll.service';
import { HttpStatusCode } from 'axios';
import { AuthGuard } from '../../auth/guards/auth.guard';
import { RolesGuard } from '../../auth/guards/role.guard';
import { CurrentUser } from '../../auth/decorators/user.decorator';
import { type JwtPayload } from '../../auth/auth.service';
import { CreatePollDto } from './dto/create-poll.dto';
import { Poll, UserRoles } from '../../database/entities';
import { Roles } from '../../auth/decorators/role.decorator';
import { PollQueryDto } from './dto/query-poll.dto';
import { UpdatePollDto } from './dto/update-poll.dto';
import { VotingStatesTypes } from '../../common/types/voting-states.types';

export interface PollOptionResult {
  optionId: string;
  label: string;
  voteCount: number;
  percentage: number;
}

export interface PollResult {
  pollId: string;
  title: string;
  description: string;
  state: VotingStatesTypes;
  expiresAt: Date;
  totalVotes: number;
  options: PollOptionResult[];
}

@UseGuards(AuthGuard)
@Controller('poll')
export class PollController {
  constructor(private readonly pollService: PollService) {}

  @HttpCode(HttpStatusCode.Created)
  @Roles([UserRoles.ADMIN])
  @UseGuards(RolesGuard)
  @Post()
  async createPoll(
    @CurrentUser() user: JwtPayload,
    @Body() payload: CreatePollDto,
  ): Promise<Poll> {
    return await this.pollService.createPoll(user.sub, payload);
  }

  @Get('results')
  getPollResults(@Query('id') pollId?: string) {
    if (pollId) {
      return this.pollService.getPollResult(pollId);
    }
    return this.pollService.getAllCompletedPollResults();
  }

  @HttpCode(HttpStatusCode.Ok)
  @Get('deleted-polls')
  @UseGuards(RolesGuard)
  @Roles([UserRoles.ADMIN])
  async getDeletedPolls() {
    return await this.pollService.getDeletedPolls();
  }

  @HttpCode(HttpStatusCode.Ok)
  @UseGuards(RolesGuard)
  @Roles([UserRoles.CANDIDATE])
  @Get('my-polls')
  async getMyPolls(@CurrentUser() user: JwtPayload) {
    return await this.pollService.getPollsByUserOptionStats(user.sub);
  }

  @HttpCode(HttpStatusCode.Ok)
  @Get(':id')
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.pollService.findOne(id);
  }

  @HttpCode(HttpStatusCode.Ok)
  @Get()
  findPolls(@Query() query: PollQueryDto) {
    if (query.state) {
      return this.pollService.findByState(query.state);
    }
    return this.pollService.findAll();
  }

  @Patch(':id')
  @UseGuards(RolesGuard)
  @Roles([UserRoles.ADMIN])
  updatePoll(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePollDto,
  ) {
    return this.pollService.updatePoll(id, dto);
  }

  @Delete(':id')
  @UseGuards(RolesGuard)
  @Roles([UserRoles.ADMIN])
  softDeletePoll(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: JwtPayload,
  ) {
    return this.pollService.softDeletePoll(id, admin.sub);
  }
}
