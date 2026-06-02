import swaggerJSDoc from 'swagger-jsdoc';
import swaggerUi from 'swagger-ui-express';

const options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'KPI Dashboard API',
      version: '1.0.0',
      description: 'REST API для веб-дашборда KPI сервисного центра "Сервис всем"',
      contact: {
        name: 'Максимов Герман Сергеевич',
        email: 'mr.ropap@yandex.ru',
      },
    },
    servers: [
      {
        url: 'http://localhost:3001/api',
        description: 'Локальный сервер',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
      schemas: {
        ServiceOrder: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            order_number: { type: 'string', example: 'ORD-20260411-0002' },
            customer_name: { type: 'string' },
            customer_phone: { type: 'string' },
            device_type: {
              type: 'string',
              enum: ['computer', 'laptop', 'household_appliance', 'phone', 'other'],
            },
            device_brand: { type: 'string', nullable: true },
            device_model: { type: 'string', nullable: true },
            issue_description: { type: 'string' },
            status: { type: 'string', enum: ['new', 'in_progress', 'completed', 'cancelled'] },
            priority: { type: 'string', enum: ['low', 'medium', 'high', 'critical'] },
            estimated_cost: { type: 'number', nullable: true },
            final_cost: { type: 'number', nullable: true },
            received_date: { type: 'string', format: 'date-time' },
            completed_date: { type: 'string', format: 'date-time', nullable: true },
            assigned_to: { type: 'string', format: 'uuid', nullable: true },
            technician_name: { type: 'string', nullable: true },
            due_date: { type: 'string', format: 'date-time', nullable: true },
            sla_hours: { type: 'number', nullable: true },
            sla_status: {
              type: 'string',
              enum: ['on_track', 'at_risk', 'overdue'],
              nullable: true,
            },
          },
        },
        Customer: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            full_name: { type: 'string' },
            phone: { type: 'string' },
            email: { type: 'string', nullable: true },
            customer_type: { type: 'string', enum: ['individual', 'business', 'vip'] },
            address: { type: 'string', nullable: true },
            notes: { type: 'string', nullable: true },
            orders_count: { type: 'integer', nullable: true },
            total_revenue: { type: 'number', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
            updated_at: { type: 'string', format: 'date-time' },
          },
        },
        Technician: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            full_name: { type: 'string' },
            specialization: { type: 'string', nullable: true },
            phone: { type: 'string', nullable: true },
            is_active: { type: 'boolean' },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        InventoryPart: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            name: { type: 'string' },
            sku: { type: 'string' },
            quantity: { type: 'integer' },
            min_stock: { type: 'integer' },
            unit_price: { type: 'number' },
            category: { type: 'string', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Integration: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            type: { type: 'string', enum: ['1c', 'email', 'sms', 'telegram', 'webhook'] },
            name: { type: 'string' },
            config: { type: 'object' },
            is_active: { type: 'boolean' },
            status: { type: 'string', enum: ['connected', 'disconnected', 'error'] },
            last_sync: { type: 'string', format: 'date-time', nullable: true },
            created_at: { type: 'string', format: 'date-time' },
          },
        },
        Profile: {
          type: 'object',
          properties: {
            id: { type: 'string', format: 'uuid' },
            email: { type: 'string', format: 'email' },
            full_name: { type: 'string' },
            role: { type: 'string', enum: ['admin', 'user'] },
          },
        },
        ErrorResponse: {
          type: 'object',
          properties: {
            error: { type: 'string' },
            details: { type: 'string', nullable: true },
          },
        },
      },
    },
    security: [{ bearerAuth: [] }],
  },
  apis: ['./routes/*.js'],
};

const swaggerSpec = swaggerJSDoc(options);

export { swaggerSpec, swaggerUi };
