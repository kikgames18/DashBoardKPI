import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { api } from './api';

describe('ApiClient', () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal('fetch', vi.fn());
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  function mockFetchResponse(status: number, body: unknown, contentType = 'application/json') {
    return {
      ok: status >= 200 && status < 300,
      status,
      headers: new Headers({ 'content-type': contentType }),
      text: async () => JSON.stringify(body),
      json: async () => body,
    };
  }

  describe('login', () => {
    it('stores token on successful login', async () => {
      const mockResponse = mockFetchResponse(200, {
        token: 'fake-jwt-token',
        user: {
          id: 'u1',
          email: 'test@test.ru',
          full_name: 'Тест',
          role: 'admin',
        },
      });
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

      const result = await api.login('test@test.ru', 'password123');

      expect(result.token).toBe('fake-jwt-token');
      expect(localStorage.getItem('token')).toBe('fake-jwt-token');
    });

    it('throws on 401 unauthorized', async () => {
      const mockResponse = mockFetchResponse(401, {
        error: 'Invalid email or password',
      });
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

      await expect(api.login('wrong@test.ru', 'bad')).rejects.toThrow('Invalid email or password');
    });

    it('throws on network error', async () => {
      (fetch as ReturnType<typeof vi.fn>).mockRejectedValue(new Error('Failed to fetch'));

      await expect(api.login('test@test.ru', 'pass')).rejects.toThrow('Failed to fetch');
    });
  });

  describe('getCurrentUser', () => {
    it('returns current user with auth header', async () => {
      localStorage.setItem('token', 'valid-token');
      const mockResponse = mockFetchResponse(200, {
        user: {
          id: 'u1',
          email: 'admin@service.ru',
          full_name: 'Администратор',
          role: 'admin',
        },
      });
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

      const result = await api.getCurrentUser();

      expect(result.user.email).toBe('admin@service.ru');
      const callArgs = (fetch as ReturnType<typeof vi.fn>).mock.calls[0];
      expect(callArgs[1].headers['Authorization']).toBe('Bearer valid-token');
    });
  });

  describe('getOrders', () => {
    it('returns list of orders', async () => {
      const mockOrders = [
        {
          id: 'o1',
          order_number: 'ORD-001',
          customer_name: 'Иванов',
          customer_phone: '79001234567',
          device_type: 'computer',
          status: 'completed',
          priority: 'normal',
          received_date: '2025-06-01T10:00:00Z',
        },
      ];
      const mockResponse = mockFetchResponse(200, mockOrders);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

      const result = await api.getOrders();

      expect(result).toHaveLength(1);
      expect(result[0].order_number).toBe('ORD-001');
    });
  });

  describe('logout', () => {
    it('removes token from localStorage', () => {
      localStorage.setItem('token', 'some-token');
      api.logout();
      expect(localStorage.getItem('token')).toBeNull();
    });
  });

  describe('getKpiMetrics', () => {
    it('returns KPI metrics with default limit', async () => {
      const mockData = [{ metric_date: '2025-06-01', total_orders: 10 }];
      const mockResponse = mockFetchResponse(200, mockData);
      (fetch as ReturnType<typeof vi.fn>).mockResolvedValue(mockResponse);

      const result = await api.getKpiMetrics();

      expect(result).toHaveLength(1);
      const callUrl = (fetch as ReturnType<typeof vi.fn>).mock.calls[0][0];
      expect(callUrl).toContain('/data/kpi-metrics?limit=7');
    });
  });
});
