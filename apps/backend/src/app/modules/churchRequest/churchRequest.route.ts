import express from 'express';
import auth from '../../middlewares/auth';
import { USER_ROLES } from '../../../enums/user';
import { ChurchRequestController } from './churchRequest.controller';

const router = express.Router();
const member = auth(USER_ROLES.USER, USER_ROLES.GUEST);
const superAdmin = auth(USER_ROLES.SUPER_ADMIN);

// App members (guests can read and save their first church; requests need an account)
router.get('/me/access', member, ChurchRequestController.getMyAccess);
router.put('/me/church', member, ChurchRequestController.setMyChurch);
router.post('/', member, ChurchRequestController.createRequest);
router.delete('/:id', member, ChurchRequestController.cancelMyRequest);

// Super admin
router.get('/', superAdmin, ChurchRequestController.listRequests);
router.get('/pending-count', superAdmin, ChurchRequestController.pendingCount);
router.patch('/users/:userId/access', superAdmin, ChurchRequestController.setUserChurchAccess);
router.patch('/:id', superAdmin, ChurchRequestController.reviewRequest);

export const ChurchRequestRoutes = router;
