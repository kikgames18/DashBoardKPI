const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3001/api';

interface LoginResponse {
  token: string;
  user: {
    id: string;
    email: string;
    full_name: string;
    role: 'admin' | 'user';
  };
}

interface RegisterResponse extends LoginResponse {}

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  phone?: string | null;
  role: 'admin' | 'user';
  created_at?: string;
}

export interface ServiceOrder {
  id: string;
  order_number: string;
  customer_id?: string | null;
  customer_name: string;
  customer_phone: string;
  customer_email?: string | null;
  customer_type?: 'individual' | 'business' | 'vip' | null;
  customer_notes?: string | null;
  device_type: string;
  device_brand: string | null;
  device_model: string | null;
  issue_description: string;
  status: string;
  priority: string;
  received_date: string;
  completed_date: string | null;
  estimated_cost: number | null;
  final_cost: number | null;
  technician_name: string | null;
  technician_profile_id?: string | null;
  assigned_to: string | null;
  due_date?: string | null;
  sla_hours?: number | null;
  sla_status?: 'on_track' | 'at_risk' | 'overdue' | null;
  has_feedback?: boolean;
}

export interface Technician {
  id: string;
  profile_id?: string | null;
  full_name: string;
  specialization: string | null;
  hire_date: string;
  is_active: boolean;
}

export interface Customer {
  id: string;
  full_name: string;
  phone: string;
  email: string | null;
  customer_type: 'individual' | 'business' | 'vip';
  notes: string | null;
  created_at: string;
  updated_at: string;
  orders_count: number;
  completed_orders_count: number;
  total_revenue: number | string;
  last_order_date: string | null;
}

export interface CustomerDetailsResponse {
  customer: Customer;
  orders: ServiceOrder[];
}

export interface InventoryPart {
  id: string;
  sku: string;
  name: string;
  category: string | null;
  manufacturer: string | null;
  compatible_devices: string | null;
  unit: string;
  quantity: number | string;
  reserved_quantity: number | string;
  available_quantity: number | string;
  min_quantity: number | string;
  cost_price: number | string | null;
  sell_price: number | string | null;
  location: string | null;
  linked_orders_count?: number;
  created_at: string;
  updated_at: string;
}

export interface StockMovement {
  id: string;
  part_id: string;
  movement_type: 'incoming' | 'outgoing' | 'reserve' | 'release' | 'writeoff' | 'adjustment';
  quantity: number | string;
  unit_cost: number | string | null;
  order_id: string | null;
  order_number?: string | null;
  sku?: string;
  part_name?: string;
  comment: string | null;
  created_by: string | null;
  created_by_email?: string | null;
  created_at: string;
}

export interface OrderPart {
  id: string;
  order_id: string;
  order_number?: string;
  part_id: string;
  sku?: string;
  part_name?: string;
  quantity: number | string;
  unit_cost: number | string | null;
  total_cost: number | string | null;
  status: 'reserved' | 'used';
  created_at: string;
  updated_at: string;
}

export interface Notification {
  id: string;
  user_id: string;
  type: 'info' | 'warning' | 'error' | 'success';
  title: string;
  message: string;
  link: string | null;
  is_read: boolean;
  created_at: string;
}

export interface AuditLogEntry {
  id: string;
  entity_type: string;
  entity_id: string;
  action: string;
  changed_by: string | null;
  changed_by_email?: string | null;
  changed_by_name?: string | null;
  old_values: unknown;
  new_values: unknown;
  changed_fields?: string[] | null;
  created_at: string;
}

export interface Attachment {
  id: string;
  file_name: string;
  file_size: number | null;
  file_type: string | null;
  created_at: string;
  uploaded_by: string | null;
}

export interface Feedback {
  id: string;
  order_id: string;
  technician_id: string | null;
  technician_name: string | null;
  order_number?: string;
  customer_name?: string;
  rating: number;
  comment: string | null;
  created_at: string;
}

export interface RevenuePlanRecord {
  id?: string;
  period_month: string;
  planned_revenue: number;
  planned_orders: number;
}

export interface KpiTarget {
  id: string;
  metric_key: string;
  name: string;
  description: string;
  target_value: number;
  unit: string;
  warning_threshold: number;
  critical_threshold: number;
  inverse: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferenceGroup {
  id: string;
  code: string;
  name: string;
  description: string | null;
  item_label: string;
  icon: string | null;
  dependency_group_id: string | null;
  dependency_group_code?: string | null;
  dependency_group_name?: string | null;
  sort_order: number;
  is_system: boolean;
  is_active: boolean;
  total_items_count?: number;
  active_items_count?: number;
  archived_items_count?: number;
}

export interface ReferenceItem {
  id: string;
  group_id: string;
  parent_item_id: string | null;
  parent_item_name?: string | null;
  parent_item_code?: string | null;
  code: string;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  sort_order: number;
  metadata: Record<string, unknown> | string;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface BusinessRule {
  id: string;
  category: string;
  name: string;
  description: string | null;
  scope_key: string | null;
  config: Record<string, unknown> | string;
  sort_order: number;
  is_system: boolean;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface ReferenceCenterOverview {
  groups: ReferenceGroup[];
  ruleCategories: Array<{
    category: string;
    total_rules_count: number;
    active_rules_count: number;
    archived_rules_count: number;
  }>;
}

export interface ReferenceGroupDetailsResponse {
  group: ReferenceGroup;
  items: ReferenceItem[];
  dependencyOptions: Array<Pick<ReferenceItem, 'id' | 'code' | 'name'>>;
}

export type IntegrationType = '1c' | 'email' | 'webhook' | 'google_sheets';

export interface Integration {
  id: string;
  type: IntegrationType;
  name: string;
  config: Record<string, unknown> | string;
  is_active: boolean;
  last_sync: string | null;
  status: 'connected' | 'disconnected' | 'error';
  created_at: string;
  updated_at?: string;
}

class ApiClient {
  private getToken(): string | null {
    return localStorage.getItem('token');
  }

  private async request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
    const token = this.getToken();
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };
    if (options.headers) {
      Object.assign(headers, options.headers as Record<string, string>);
    }

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(`${API_URL}${endpoint}`, {
        ...options,
        headers,
      });

      if (!response.ok) {
        let errorMessage = `HTTP error! status: ${response.status}`;
        try {
          const errorData = await response.json();
          errorMessage = errorData.error || errorData.message || errorMessage;
        } catch (e) {
          // Если ответ не JSON, пытаемся получить текст
          try {
            const text = await response.text();
            if (text) {
              errorMessage = text.substring(0, 200); // Ограничиваем длину
            }
          } catch (textError) {
            // Игнорируем ошибку парсинга текста
          }
        }
        throw new Error(errorMessage);
      }

      // Проверяем, есть ли контент для парсинга
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        const text = await response.text();
        return text ? JSON.parse(text) : null as unknown as T;
      }

      return response.json();
    } catch (error: any) {
      // Если это уже наша ошибка, пробрасываем дальше
      if (error.message && error.message.includes('HTTP error')) {
        throw error;
      }
      // Иначе это сетевая ошибка
      console.error('Network error:', error);
      throw new Error(error.message || 'Network error: Failed to fetch');
    }
  }

  async login(email: string, password: string): Promise<LoginResponse> {
    const data = await this.request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    return data;
  }

  async register(email: string, password: string, fullName: string, phone?: string): Promise<RegisterResponse> {
    const data = await this.request<RegisterResponse>('/auth/register', {
      method: 'POST',
      body: JSON.stringify({ email, password, fullName, phone }),
    });
    if (data.token) {
      localStorage.setItem('token', data.token);
    }
    return data;
  }

  async getCurrentUser(): Promise<{ user: Profile }> {
    return this.request<{ user: Profile }>('/auth/me');
  }

  async getKpiMetrics(limit: number = 7): Promise<unknown[]> {
    return this.request(`/data/kpi-metrics?limit=${limit}`);
  }

  async getKpiTrend(metric: string, days: number = 14): Promise<{ date: string; value: number }[]> {
    return this.request(`/data/kpi-metrics/trend?metric=${metric}&days=${days}`);
  }

  async getOrders(): Promise<ServiceOrder[]> {
    return this.request<ServiceOrder[]>('/data/orders');
  }

  async getCustomers(): Promise<Customer[]> {
    return this.request<Customer[]>('/data/customers');
  }

  async getCustomer(id: string): Promise<CustomerDetailsResponse> {
    return this.request<CustomerDetailsResponse>(`/data/customers/${id}`);
  }

  async createCustomer(data: {
    full_name: string;
    phone: string;
    email?: string;
    customer_type?: 'individual' | 'business' | 'vip';
    notes?: string;
  }) {
    return this.request<Customer>('/data/customers', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateCustomer(
    id: string,
    data: {
      full_name?: string;
      phone?: string;
      email?: string;
      customer_type?: 'individual' | 'business' | 'vip';
      notes?: string;
    },
  ) {
    return this.request<Customer>(`/data/customers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteCustomer(id: string) {
    return this.request(`/data/customers/${id}`, {
      method: 'DELETE',
    });
  }

  async getInventoryParts(): Promise<InventoryPart[]> {
    return this.request<InventoryPart[]>('/data/inventory/parts');
  }

  async createInventoryPart(data: {
    sku: string;
    name: string;
    category?: string;
    manufacturer?: string;
    compatible_devices?: string;
    unit?: string;
    quantity?: number;
    min_quantity?: number;
    cost_price?: number;
    sell_price?: number;
    location?: string;
  }) {
    return this.request<InventoryPart>('/data/inventory/parts', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateInventoryPart(
    id: string,
    data: {
      sku?: string;
      name?: string;
      category?: string;
      manufacturer?: string;
      compatible_devices?: string;
      unit?: string;
      min_quantity?: number;
      cost_price?: number;
      sell_price?: number;
      location?: string;
    },
  ) {
    return this.request<InventoryPart>(`/data/inventory/parts/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async getStockMovements(limit?: number): Promise<StockMovement[]> {
    const url = limit ? `/data/inventory/movements?limit=${limit}` : '/data/inventory/movements';
    return this.request<StockMovement[]>(url);
  }

  async createStockMovement(
    id: string,
    data: {
      movement_type: 'incoming' | 'outgoing' | 'adjustment' | 'writeoff';
      quantity: number;
      unit_cost?: number;
      comment?: string;
    },
  ) {
    return this.request<InventoryPart>(`/data/inventory/parts/${id}/movements`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async getOrderParts(): Promise<OrderPart[]> {
    return this.request<OrderPart[]>('/data/inventory/order-parts');
  }

  async reservePartForOrder(
    orderId: string,
    data: {
      part_id: string;
      quantity: number;
    },
  ) {
    return this.request<OrderPart>(`/data/inventory/orders/${orderId}/parts`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async useReservedPart(orderPartId: string) {
    return this.request<OrderPart>(`/data/inventory/order-parts/${orderPartId}/use`, {
      method: 'PATCH',
    });
  }

  async releaseReservedPart(orderPartId: string) {
    return this.request(`/data/inventory/order-parts/${orderPartId}`, {
      method: 'DELETE',
    });
  }

  async getTechnicians(): Promise<Technician[]> {
    return this.request<Technician[]>('/data/technicians');
  }

  async createTechnician(data: {
    full_name: string;
    specialization?: string;
    hire_date?: string;
    is_active?: boolean;
  }) {
    return this.request('/data/technicians', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async createOrder(data: {
    customer_id?: string;
    customer_name: string;
    customer_phone: string;
    customer_email?: string;
    customer_type?: 'individual' | 'business' | 'vip';
    customer_notes?: string;
    device_type: string;
    device_brand?: string;
    device_model?: string;
    issue_description: string;
    status?: string;
    priority?: string;
    estimated_cost?: number;
    assigned_to?: string;
    due_date?: string;
    sla_hours?: number;
  }) {
    return this.request('/data/orders', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateOrder(
    id: string,
    data: {
      customer_id?: string | null;
      customer_name?: string;
      customer_phone?: string;
      customer_email?: string;
      customer_type?: 'individual' | 'business' | 'vip';
      customer_notes?: string;
      device_type?: string;
      device_brand?: string;
      device_model?: string;
      issue_description?: string;
      status?: string;
      priority?: string;
      estimated_cost?: number;
      final_cost?: number;
      assigned_to?: string | null;
      completed_date?: string | null;
      due_date?: string | null;
      sla_hours?: number;
    },
  ) {
    return this.request(`/data/orders/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteOrder(id: string) {
    return this.request(`/data/orders/${id}`, {
      method: 'DELETE',
    });
  }

  async updateTechnician(
    id: string,
    data: {
      full_name: string;
      specialization?: string;
      hire_date?: string;
      is_active?: boolean;
    },
  ) {
    return this.request(`/data/technicians/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteTechnician(id: string) {
    return this.request(`/data/technicians/${id}`, {
      method: 'DELETE',
    });
  }

  async getProfile() {
    return this.request<Profile>('/data/profile');
  }

  async updateProfile(data: { full_name?: string; email?: string; phone?: string }) {
    return this.request<Profile>('/data/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async changePassword(currentPassword: string, newPassword: string) {
    return this.request('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  async getNotifications(unreadOnly?: boolean): Promise<Notification[]> {
    const url = unreadOnly ? '/data/notifications?unread_only=true' : '/data/notifications';
    return this.request<Notification[]>(url);
  }

  async markNotificationAsRead(id: string) {
    return this.request(`/data/notifications/${id}/read`, {
      method: 'PUT',
    });
  }

  async markAllNotificationsAsRead() {
    return this.request('/data/notifications/read-all', {
      method: 'PUT',
    });
  }

  async getAuditLog(
    entityType?: string,
    entityId?: string,
    limit?: number,
  ): Promise<AuditLogEntry[]> {
    const params = new URLSearchParams();
    if (entityType) params.append('entity_type', entityType);
    if (entityId) params.append('entity_id', entityId);
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return this.request<AuditLogEntry[]>(`/data/audit-log${query ? '?' + query : ''}`);
  }

  async getOrderAttachments(orderId: string): Promise<Attachment[]> {
    return this.request<Attachment[]>(`/data/orders/${orderId}/attachments`);
  }

  async uploadOrderAttachment(orderId: string, file: File) {
    const formData = new FormData();
    formData.append('file', file);

    const token = this.getToken();
    const response = await fetch(`${API_URL}/data/orders/${orderId}/attachments`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
      },
      body: formData,
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error || 'Ошибка при загрузке файла');
    }

    return response.json();
  }

  async deleteAttachment(id: string) {
    return this.request(`/data/attachments/${id}`, {
      method: 'DELETE',
    });
  }

  async downloadAttachment(id: string): Promise<Blob> {
    const token = this.getToken();
    const response = await fetch(`${API_URL}/data/attachments/${id}/download`, {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    if (!response.ok) {
      throw new Error('Ошибка при скачивании файла');
    }

    return response.blob();
  }

  async createBackup() {
    return this.request('/data/backup/create', {
      method: 'POST',
    });
  }

  async restoreBackup(backup: any) {
    return this.request('/data/backup/restore', {
      method: 'POST',
      body: JSON.stringify({ backup }),
    });
  }

  logout() {
    localStorage.removeItem('token');
  }

  // SLA
  async recalculateSLA() {
    return this.request('/data/sla/recalculate', {
      method: 'POST',
    });
  }

  // Feedback
  async getAllFeedbacks(): Promise<Feedback[]> {
    return this.request<Feedback[]>('/data/feedback');
  }

  async getOrderFeedback(orderId: string): Promise<Feedback[]> {
    return this.request<Feedback[]>(`/data/orders/${orderId}/feedback`);
  }

  async createOrderFeedback(orderId: string, data: { rating: number; comment?: string }) {
    return this.request(`/data/orders/${orderId}/feedback`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // Revenue plan
  async getRevenuePlan(year?: number): Promise<RevenuePlanRecord[]> {
    const url = year ? `/data/revenue-plan?year=${year}` : '/data/revenue-plan';
    return this.request<RevenuePlanRecord[]>(url);
  }

  async upsertRevenuePlan(data: {
    id?: string;
    period_month: string;
    planned_revenue: number;
    planned_orders: number;
  }) {
    if (data.id) {
      return this.request(`/data/revenue-plan/${data.id}`, {
        method: 'PUT',
        body: JSON.stringify({
          period_month: data.period_month,
          planned_revenue: data.planned_revenue,
          planned_orders: data.planned_orders,
        }),
      });
    }
    return this.request('/data/revenue-plan', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  // KPI Targets
  async getKpiTargets(): Promise<KpiTarget[]> {
    return this.request<KpiTarget[]>('/data/kpi-targets');
  }

  async createKpiTarget(data: Partial<KpiTarget>) {
    return this.request<KpiTarget>('/data/kpi-targets', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateKpiTarget(id: string, data: Partial<KpiTarget>) {
    return this.request<KpiTarget>(`/data/kpi-targets/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteKpiTarget(id: string) {
    return this.request(`/data/kpi-targets/${id}`, {
      method: 'DELETE',
    });
  }

  async upsertKpiTargetValue(metricKey: string, targetValue: number) {
    return this.request<KpiTarget>(`/data/kpi-targets/by-key/${metricKey}`, {
      method: 'PATCH',
      body: JSON.stringify({ target_value: targetValue }),
    });
  }

  // API Keys
  async getApiKeys(): Promise<unknown[]> {
    return this.request<unknown[]>('/data/api-keys');
  }

  async createApiKey(name: string) {
    return this.request('/data/api-keys', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async deleteApiKey(id: string) {
    return this.request(`/data/api-keys/${id}`, {
      method: 'DELETE',
    });
  }

  async toggleApiKey(id: string) {
    return this.request(`/data/api-keys/${id}/toggle`, {
      method: 'PATCH',
    });
  }

  // Integrations
  async getIntegrations(): Promise<Integration[]> {
    return this.request<Integration[]>('/data/integrations');
  }

  async createIntegration(data: {
    type: IntegrationType;
    name: string;
    config: Record<string, any>;
  }) {
    return this.request('/data/integrations', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateIntegration(
    id: string,
    data: {
      name?: string;
      config?: Record<string, any>;
      is_active?: boolean;
      status?: 'connected' | 'disconnected' | 'error';
    },
  ) {
    return this.request(`/data/integrations/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async deleteIntegration(id: string) {
    return this.request(`/data/integrations/${id}`, {
      method: 'DELETE',
    });
  }

  async testIntegration(id: string) {
    return this.request(`/data/integrations/${id}/test`, {
      method: 'POST',
    });
  }

  // Integration Logs
  async getIntegrationLogs(integrationId?: string, limit?: number) {
    const params = new URLSearchParams();
    if (integrationId) params.append('integration_id', integrationId);
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return this.request(`/data/integration-logs${query ? `?${query}` : ''}`);
  }

  // Webhooks
  async triggerWebhook(id: string, eventType: string, payload?: any) {
    return this.request(`/data/webhooks/${id}/trigger`, {
      method: 'POST',
      body: JSON.stringify({ event_type: eventType, payload }),
    });
  }

  async getWebhookEvents(id: string, limit?: number) {
    const params = new URLSearchParams();
    if (limit) params.append('limit', limit.toString());
    const query = params.toString();
    return this.request(`/data/webhooks/${id}/events${query ? `?${query}` : ''}`);
  }

  async getReferenceCenterOverview(): Promise<ReferenceCenterOverview> {
    return this.request<ReferenceCenterOverview>('/data/reference-center/overview');
  }

  async getReferenceGroupItems(
    groupId: string,
    includeArchived = true,
  ): Promise<ReferenceGroupDetailsResponse> {
    return this.request<ReferenceGroupDetailsResponse>(
      `/data/reference-center/groups/${groupId}/items?include_archived=${includeArchived}`,
    );
  }

  async createReferenceItem(
    groupId: string,
    data: {
      parent_item_id?: string | null;
      code: string;
      name: string;
      description?: string;
      color?: string;
      icon?: string;
      sort_order?: number;
      metadata?: Record<string, unknown> | string;
      is_active?: boolean;
    },
  ) {
    return this.request<ReferenceItem>(`/data/reference-center/groups/${groupId}/items`, {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateReferenceItem(
    id: string,
    data: {
      parent_item_id?: string | null;
      code: string;
      name: string;
      description?: string;
      color?: string;
      icon?: string;
      sort_order?: number;
      metadata?: Record<string, unknown> | string;
      is_active?: boolean;
    },
  ) {
    return this.request<ReferenceItem>(`/data/reference-center/items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async archiveReferenceItem(id: string, is_active: boolean) {
    return this.request<ReferenceItem>(`/data/reference-center/items/${id}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active }),
    });
  }

  async getBusinessRules(category?: string, includeArchived = true): Promise<BusinessRule[]> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    params.append('include_archived', String(includeArchived));
    return this.request<BusinessRule[]>(`/data/reference-center/rules?${params.toString()}`);
  }

  async createBusinessRule(data: {
    category: string;
    name: string;
    description?: string;
    scope_key?: string;
    config?: Record<string, unknown> | string;
    sort_order?: number;
    is_active?: boolean;
  }) {
    return this.request<BusinessRule>('/data/reference-center/rules', {
      method: 'POST',
      body: JSON.stringify(data),
    });
  }

  async updateBusinessRule(
    id: string,
    data: {
      category: string;
      name: string;
      description?: string;
      scope_key?: string;
      config?: Record<string, unknown> | string;
      sort_order?: number;
      is_active?: boolean;
    },
  ) {
    return this.request<BusinessRule>(`/data/reference-center/rules/${id}`, {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  async archiveBusinessRule(id: string, is_active: boolean) {
    return this.request<BusinessRule>(`/data/reference-center/rules/${id}/archive`, {
      method: 'PATCH',
      body: JSON.stringify({ is_active }),
    });
  }
}

export const api = new ApiClient();
