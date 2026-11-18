import { Request, Response } from 'express';
import catchAsync from '../../../shared/catchAsync';
import sendResponse from '../../../shared/sendResponse';
import { ChurchInfoService } from './churchInfo.service';
import { USER_ROLES } from '../../../enums/user';

const getChurchInfo = catchAsync(async (req: Request, res: Response) => {
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  const result = await ChurchInfoService.getChurchInfo(churchId);
  
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Church info retrieved successfully',
    data: { content: result.content },
  });
});

const getAdminChurchInfo = catchAsync(async (req: Request, res: Response) => {
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  const result = await ChurchInfoService.getChurchInfo(churchId);
  
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Church info retrieved successfully',
    data: result,
  });
});

const updateChurchInfo = catchAsync(async (req: Request, res: Response) => {
  // Try to use email if available, otherwise name, fallback to "Admin"
  const adminName = req.user?.email || req.user?.name || 'Admin';
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  
  const result = await ChurchInfoService.updateChurchInfo(req.body, adminName, churchId);
  
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Church info updated successfully',
    data: result,
  });
});

const getContactAndMission = catchAsync(async (req: Request, res: Response) => {
  const churchId = req.churchId || (req.user?.role !== USER_ROLES.SUPER_ADMIN ? req.user?.church : undefined);
  const result = await ChurchInfoService.getChurchInfo(churchId);
  
  sendResponse(res, {
    statusCode: 200,
    success: true,
    message: 'Contact info and mission retrieved successfully',
    data: {
      address: result.contact_address,
      sunday_service: (result.sunday_service_start_time && result.sunday_service_end_time) 
        ? `${result.sunday_service_start_time},${result.sunday_service_end_time}` 
        : result.sunday_service_time,
      email: result.contact_email,
      website: result.contact_website,
      our_mission: result.our_mission_quote,
      social_links: result.social_links,
      notification_defaults: {
        sermon: result.default_sermon_notification ?? false,
        devotional: result.default_devotional_notification ?? false,
        event: result.default_event_notification ?? false,
        prayer: result.default_prayer_notification ?? false,
        service_reminder: result.default_service_reminder_notification ?? false,
        custom: result.default_custom_notification ?? true,
      }
    },
  });
});

export const ChurchInfoController = {
  getChurchInfo,
  getAdminChurchInfo,
  updateChurchInfo,
  getContactAndMission,
};
