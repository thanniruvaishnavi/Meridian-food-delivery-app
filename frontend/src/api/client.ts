import axios from 'axios'

// Use relative path — requests go through Vite dev server proxy to backend:8000
// This avoids CORS issues since the browser talks only to localhost:3000
const apiClient = axios.create({ baseURL: '/api' })

apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

apiClient.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    console.error('[API Error]', error.config?.url, error.response?.status, error.response?.data)
    return Promise.reject(error)
  }
)

export const authAPI = { 
    register: (data: any) => apiClient.post('/auth/register', data), 
    login: (data: any) => apiClient.post('/auth/login', data), 
    getMe: () => apiClient.get('/auth/me'), 
    updateMe: (data: any) => apiClient.put('/auth/me', data) 
}

export const restaurantAPI = { 
    list: (openOnly: boolean = false) => apiClient.get(`/restaurants${openOnly ? '?open_only=true' : ''}`), 
    getMine: () => apiClient.get('/restaurants/mine'), 
    get: (id: string) => apiClient.get(`/restaurants/${id}`), 
    create: (data: any) => apiClient.post('/restaurants', data), 
    update: (id: string, data: any) => apiClient.put(`/restaurants/${id}`, data), 
    toggleOpen: (id: string) => apiClient.patch(`/restaurants/${id}/toggle`), 
    getOrders: (id: string) => apiClient.get(`/restaurants/${id}/orders`), 
    addMenuItem: (id: string, data: any) => apiClient.post(`/restaurants/${id}/menu`, data), 
    updateMenuItem: (id: string, itemId: string, data: any) => apiClient.patch(`/restaurants/${id}/menu/${itemId}`, data),
    checkSafeBite: (data: { dish_name: string; dish_description?: string; allergies: string[]; dietary_preferences?: string }) => apiClient.post('/restaurants/safebite-check', data)
}

export const orderAPI = { 
    create: (data: any) => apiClient.post('/orders', data), 
    list: () => apiClient.get('/orders'), 
    get: (id: string) => apiClient.get(`/orders/${id}`), 
    confirm: (id: string) => apiClient.post(`/orders/${id}/confirm`), 
    startPreparing: (id: string) => apiClient.post(`/orders/${id}/preparing`), 
    markReady: (id: string) => apiClient.post(`/orders/${id}/ready`), 
    accept: (id: string) => apiClient.post(`/orders/${id}/accept`), 
    reject: (id: string) => apiClient.post(`/orders/${id}/reject`), 
    pickup: (id: string) => apiClient.post(`/orders/${id}/pickup`), 
    deliver: (id: string) => apiClient.post(`/orders/${id}/deliver`), 
    cancel: (id: string) => apiClient.post(`/orders/${id}/cancel`),
    getTracking: (id: string) => apiClient.get(`/orders/${id}/tracking`) 
}

export const deliveryAPI = { 
    createProfile: (data: any) => apiClient.post('/delivery/profile', data), 
    getProfile: () => apiClient.get('/delivery/profile'), 
    updateLocation: (lat: number, lng: number) => apiClient.put('/delivery/location', { latitude: lat, longitude: lng }), 
    toggleAvailability: () => apiClient.patch('/delivery/availability'), 
    getAssignments: () => apiClient.get('/delivery/assignments') 
}

export const supportAPI = { 
    createTicket: (data: any) => apiClient.post('/support/tickets', data), 
    getTickets: () => apiClient.get('/support/tickets'), 
    getTicket: (id: string) => apiClient.get(`/support/tickets/${id}`), 
    sendMessage: (ticketId: string, data: any) => apiClient.post(`/support/tickets/${ticketId}/messages`, data), 
    getRAGResponse: (data: any) => apiClient.post('/support/rag-query', data), 
    escalate: (id: string) => apiClient.patch(`/support/tickets/${id}/escalate`), 
    resolve: (id: string) => apiClient.patch(`/support/tickets/${id}/resolve`) 
}

export const adminAPI = { 
    getDashboard: () => apiClient.get('/admin/dashboard'), 
    getOrders: () => apiClient.get('/admin/orders'), 
    getUsers: () => apiClient.get('/admin/users'), 
    getTickets: () => apiClient.get('/admin/support/tickets'), 
    resolveTicket: (id: string) => apiClient.patch(`/admin/support/tickets/${id}/resolve`) 
}

export default apiClient
