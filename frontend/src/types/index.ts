export type UserRole = 'customer' | 'restaurant_owner' | 'delivery_partner' | 'admin'
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready_for_pickup' | 'assigned' | 'picked_up' | 'delivered' | 'cancelled' | 'failed'
export type OrderPriority = 'low' | 'normal' | 'high' | 'urgent'
export type IssueCategory = 'missing_item' | 'wrong_order' | 'late_delivery' | 'refund_request' | 'order_cancelled' | 'quality_issue' | 'delivery_partner_issue' | 'other'
export type TicketStatus = 'open' | 'auto_resolved' | 'escalated' | 'resolved' | 'closed'

export interface User { 
  id: string; 
  email: string; 
  full_name: string; 
  phone?: string; 
  role: UserRole; 
  is_active: boolean; 
  created_at: string;
  profile_picture_url?: string;
  dietary_preferences?: string;
  allergies?: string;
  membership_plan?: string;
  savings_amount?: number;
  wallet_balance?: number;
  saved_address?: string;
  vouchers_count?: number;
  delivery_profile?: DeliveryPartnerProfile;
  restaurants?: Restaurant[];
}

export interface Restaurant { 
  id: string; 
  owner_id?: string;
  name: string; 
  description: string; 
  address: string; 
  place?: string;
  latitude: number; 
  longitude: number; 
  phone: string; 
  cuisine_type: string; 
  is_open: boolean; 
  avg_prep_time_minutes: number; 
  rating: number; 
  total_ratings?: number;
  image_url?: string; 
  menu_items?: MenuItem[];
  fssai_license?: string;
  pan_number?: string;
  gstin?: string;
  bank_name?: string;
  bank_account_no?: string;
  bank_ifsc?: string;
  bank_account_holder?: string;
  local_trade_license?: string;
  owner_name?: string;
  owner_kyc_type?: string;
  owner_kyc_number?: string;
  is_verified?: boolean;
  verification_status?: string;
}

export interface MenuItem { id: string; restaurant_id: string; name: string; description: string; price: number; category: string; is_available: boolean; preparation_time_minutes: number; image_url?: string; is_veg?: boolean }
export interface OrderItem { id: string; menu_item_id: string; quantity: number; unit_price: number; subtotal: number; menu_item?: MenuItem }
export interface Order { 
  id: string; 
  customer_id: string; 
  restaurant_id: string; 
  delivery_partner_id?: string; 
  status: OrderStatus; 
  priority: OrderPriority; 
  total_amount: number; 
  delivery_address: string; 
  delivery_latitude?: number;
  delivery_longitude?: number;
  special_instructions?: string; 
  estimated_delivery_time?: string; 
  actual_delivery_time?: string; 
  retry_count: number; 
  created_at: string; 
  updated_at: string; 
  items?: OrderItem[]; 
  restaurant?: Restaurant 
}
export interface DeliveryPartnerProfile { 
  id: string; 
  user_id: string; 
  vehicle_type: string; 
  vehicle_number?: string;
  driving_license_no?: string;
  aadhaar_no?: string;
  emergency_contact?: string;
  city?: string;
  is_available: boolean; 
  current_latitude?: number; 
  current_longitude?: number; 
  total_deliveries: number; 
  rating: number; 
  workload_score: number 
}

export interface SafeBiteCheckResponse {
  dish_name: string;
  is_safe: boolean;
  safety_score: number;
  allergen_warnings: string[];
  dietary_compatibilities: string[];
  safe_substitutions: string[];
  chef_instruction: string;
}
export interface SupportTicket { id: string; customer_id: string; order_id?: string; category: IssueCategory; status: TicketStatus; issue_description: string; rag_response?: string; auto_resolved: boolean; created_at: string }
export interface SupportMessage { id: string; ticket_id: string; sender_id: string; is_bot: boolean; message: string; created_at: string }
export interface AuthToken { access_token: string; token_type: string }
export interface WSMessage { event: string; data: any; timestamp: string }

export interface PartnerTrackingInfo {
  id: string;
  name: string;
  phone: string;
  vehicle_type: string;
  rating: number;
  total_deliveries: number;
  current_latitude: number;
  current_longitude: number;
}

export interface OrderTrackingInfo {
  order_id: string;
  status: OrderStatus;
  priority: OrderPriority;
  total_amount: number;
  estimated_delivery_time?: string;
  delivery: {
    address: string;
    latitude: number;
    longitude: number;
  };
  restaurant: {
    id: string;
    name: string;
    address: string;
    latitude: number;
    longitude: number;
    cuisine_type: string;
  };
  partner?: PartnerTrackingInfo | null;
  delivery_pin: string;
}

export type PaymentMode = 'upi' | 'card' | 'netbanking' | 'cod';
export interface PaymentResult {
  mode: PaymentMode;
  transactionId: string;
  paidAmount: number;
  status: 'success' | 'failed';
  details?: string;
}

