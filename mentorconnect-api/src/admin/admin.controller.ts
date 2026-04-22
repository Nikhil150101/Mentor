import {
  Controller, Get, Patch, Body, Param, Query, UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';
import { AdminService } from './admin.service';
import { Roles, CurrentUser } from '../common/decorators';
import { RolesGuard } from '../common/guards';
import { Role } from '@prisma/client';

@ApiTags('Admin')
@ApiBearerAuth()
@UseGuards(AuthGuard('jwt'), RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin')
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('dashboard')
  @ApiOperation({ summary: 'Get admin dashboard KPIs' })
  async getDashboard() {
    return this.adminService.getDashboard();
  }

  @Get('users')
  @ApiOperation({ summary: 'List all users (paginated, searchable)' })
  async getUsers(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('search') search?: string,
    @Query('role') role?: string,
  ) {
    return this.adminService.getUsers({ page, limit, search, role });
  }

  @Patch('users/:id/suspend')
  @ApiOperation({ summary: 'Suspend a user' })
  async suspendUser(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.suspendUser(id, adminId);
  }

  @Patch('users/:id/unsuspend')
  @ApiOperation({ summary: 'Unsuspend a user' })
  async unsuspendUser(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.unsuspendUser(id, adminId);
  }

  @Get('mentors/applications')
  @ApiOperation({ summary: 'List mentor applications' })
  async getMentorApplications(
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getMentorApplications(status, page, limit);
  }

  @Patch('mentors/:id/approve')
  @ApiOperation({ summary: 'Approve mentor application' })
  async approveMentor(@Param('id') id: string, @CurrentUser('id') adminId: string) {
    return this.adminService.approveMentor(id, adminId);
  }

  @Patch('mentors/:id/reject')
  @ApiOperation({ summary: 'Reject mentor application' })
  async rejectMentor(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { reason: string },
  ) {
    return this.adminService.rejectMentor(id, adminId, body.reason);
  }

  @Get('transactions')
  @ApiOperation({ summary: 'List all transactions' })
  async getTransactions(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getTransactions(page, limit);
  }

  @Get('bookings')
  @ApiOperation({ summary: 'List all bookings (admin)' })
  async getBookings(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
    @Query('status') status?: string,
  ) {
    return this.adminService.getBookings(page, limit, status);
  }

  @Get('disputes')
  @ApiOperation({ summary: 'List all disputes' })
  async getDisputes(
    @Query('status') status?: string,
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getDisputes(status, page, limit);
  }

  @Patch('disputes/:id/resolve')
  @ApiOperation({ summary: 'Resolve a dispute' })
  async resolveDispute(
    @Param('id') id: string,
    @CurrentUser('id') adminId: string,
    @Body() body: { resolution: string; status: string },
  ) {
    return this.adminService.resolveDispute(id, adminId, body);
  }

  @Get('active-sessions')
  @ApiOperation({ summary: 'List all currently active sessions' })
  async getActiveSessions() {
    return this.adminService.getActiveSessions();
  }

  @Get('mentors-detailed')
  @ApiOperation({ summary: 'List mentors with full stats (earnings, sessions, status)' })
  async getMentorsDetailed(
    @Query('page') page?: number,
    @Query('limit') limit?: number,
  ) {
    return this.adminService.getMentorsDetailed(page, limit);
  }
}
