import express from 'express';
import { authenticateUser } from '../auth.js';

import kpiRoutes from './kpi.js';
import ordersRoutes from './orders.js';
import customersRoutes from './customers.js';
import techniciansRoutes from './technicians.js';
import inventoryRoutes from './inventory.js';
import profileRoutes from './profile.js';
import notificationsRoutes from './notifications.js';
import backupRoutes from './backup.js';
import auditRoutes from './audit.js';
import feedbackRoutes from './feedback.js';
import revenuePlanRoutes from './revenue-plan.js';
import kpiTargetsRoutes from './kpi-targets.js';
import integrationsRoutes from './integrations.js';
import referenceRoutes from './reference.js';
import filesRoutes from './files.js';

const router = express.Router();

router.use(authenticateUser);

router.use('/kpi-metrics', kpiRoutes);
router.use('/orders', ordersRoutes);
router.use('/customers', customersRoutes);
router.use('/technicians', techniciansRoutes);
router.use('/inventory', inventoryRoutes);
router.use('/profile', profileRoutes);
router.use('/notifications', notificationsRoutes);
router.use('/backup', backupRoutes);
router.use('/audit-log', auditRoutes);
router.use('/feedback', feedbackRoutes);
router.use('/revenue-plan', revenuePlanRoutes);
router.use('/kpi-targets', kpiTargetsRoutes);
// integrationsRoutes contains /api-keys, /integrations, /integration-logs, /webhooks
router.use('/', integrationsRoutes);
router.use('/reference-center', referenceRoutes);
router.use('/attachments', filesRoutes);

export default router;
