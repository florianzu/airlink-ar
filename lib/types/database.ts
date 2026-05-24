// =============================================================================
// AirLink — Database types
//
// Escrito a mano para que coincida con las migraciones en /supabase/migrations.
// Cuando tengas Supabase corriendo local, regeneralo con:
//     npm run supabase:types
// El comando va a sobrescribir este archivo con la versión generada por la CLI.
// =============================================================================

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          full_name: string | null;
          dni: string | null;
          phone: string | null;
          role: Database['public']['Enums']['user_role'] | null;
          avatar_url: string | null;
          rating_avg: number | null;
          rating_count: number;
          completed_flights: number;
          terms_accepted_at: string | null;
          onboarded_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          full_name?: string | null;
          dni?: string | null;
          phone?: string | null;
          role?: Database['public']['Enums']['user_role'] | null;
          avatar_url?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
          completed_flights?: number;
          terms_accepted_at?: string | null;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          full_name?: string | null;
          dni?: string | null;
          phone?: string | null;
          role?: Database['public']['Enums']['user_role'] | null;
          avatar_url?: string | null;
          rating_avg?: number | null;
          rating_count?: number;
          completed_flights?: number;
          terms_accepted_at?: string | null;
          onboarded_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      pilot_credentials: {
        Row: {
          id: string;
          user_id: string;
          license_type: Database['public']['Enums']['license_type'];
          license_number: string;
          license_expiry: string | null;
          verified: boolean;
          verified_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          license_type: Database['public']['Enums']['license_type'];
          license_number: string;
          license_expiry?: string | null;
          verified?: boolean;
          verified_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          license_type?: Database['public']['Enums']['license_type'];
          license_number?: string;
          license_expiry?: string | null;
          verified?: boolean;
          verified_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'pilot_credentials_user_id_fkey'; columns: ['user_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
      aircraft: {
        Row: {
          id: string;
          owner_id: string;
          model: string;
          registration: string;
          seats: number;
          hourly_cost: number;
          base_airport: string;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          model: string;
          registration: string;
          seats: number;
          hourly_cost: number;
          base_airport: string;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          model?: string;
          registration?: string;
          seats?: number;
          hourly_cost?: number;
          base_airport?: string;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'aircraft_owner_id_fkey'; columns: ['owner_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
      flights: {
        Row: {
          id: string;
          pilot_id: string;
          aircraft_id: string;
          origin: string;
          destination: string;
          departure_at: string;
          seats_total: number;
          seats_available: number;
          price_per_seat: number;
          status: Database['public']['Enums']['flight_status'];
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          pilot_id: string;
          aircraft_id: string;
          origin: string;
          destination: string;
          departure_at: string;
          seats_total: number;
          seats_available: number;
          price_per_seat: number;
          status?: Database['public']['Enums']['flight_status'];
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          pilot_id?: string;
          aircraft_id?: string;
          origin?: string;
          destination?: string;
          departure_at?: string;
          seats_total?: number;
          seats_available?: number;
          price_per_seat?: number;
          status?: Database['public']['Enums']['flight_status'];
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'flights_pilot_id_fkey'; columns: ['pilot_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'flights_aircraft_id_fkey'; columns: ['aircraft_id']; referencedRelation: 'aircraft'; referencedColumns: ['id'] }
        ];
      };
      flight_requests: {
        Row: {
          id: string;
          passenger_id: string;
          origin: string;
          destination: string;
          desired_date: string;
          offered_amount: number;
          status: Database['public']['Enums']['request_status'];
          accepted_by: string | null;
          requires_commercial: boolean;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          passenger_id: string;
          origin: string;
          destination: string;
          desired_date: string;
          offered_amount: number;
          status?: Database['public']['Enums']['request_status'];
          accepted_by?: string | null;
          requires_commercial?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          passenger_id?: string;
          origin?: string;
          destination?: string;
          desired_date?: string;
          offered_amount?: number;
          status?: Database['public']['Enums']['request_status'];
          accepted_by?: string | null;
          requires_commercial?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'flight_requests_passenger_id_fkey'; columns: ['passenger_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'flight_requests_accepted_by_fkey'; columns: ['accepted_by']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
      bookings: {
        Row: {
          id: string;
          flight_id: string;
          passenger_id: string;
          seat_number: number;
          status: Database['public']['Enums']['booking_status'];
          payment_simulated_at: string | null;
          flown_at: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          flight_id: string;
          passenger_id: string;
          seat_number: number;
          status?: Database['public']['Enums']['booking_status'];
          payment_simulated_at?: string | null;
          flown_at?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          flight_id?: string;
          passenger_id?: string;
          seat_number?: number;
          status?: Database['public']['Enums']['booking_status'];
          payment_simulated_at?: string | null;
          flown_at?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'bookings_flight_id_fkey'; columns: ['flight_id']; referencedRelation: 'flights'; referencedColumns: ['id'] },
          { foreignKeyName: 'bookings_passenger_id_fkey'; columns: ['passenger_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
      ratings: {
        Row: {
          id: string;
          booking_id: string;
          from_user: string;
          to_user: string;
          stars: number;
          comment: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          booking_id: string;
          from_user: string;
          to_user: string;
          stars: number;
          comment?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          booking_id?: string;
          from_user?: string;
          to_user?: string;
          stars?: number;
          comment?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'ratings_booking_id_fkey'; columns: ['booking_id']; referencedRelation: 'bookings'; referencedColumns: ['id'] },
          { foreignKeyName: 'ratings_from_user_fkey'; columns: ['from_user']; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'ratings_to_user_fkey'; columns: ['to_user']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
      aircraft_rentals: {
        Row: {
          id: string;
          owner_id: string;
          aircraft_id: string;
          hourly_price: number | null;
          daily_price: number | null;
          location: string;
          available: boolean;
          notes: string | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          owner_id: string;
          aircraft_id: string;
          hourly_price?: number | null;
          daily_price?: number | null;
          location: string;
          available?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          owner_id?: string;
          aircraft_id?: string;
          hourly_price?: number | null;
          daily_price?: number | null;
          location?: string;
          available?: boolean;
          notes?: string | null;
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'aircraft_rentals_owner_id_fkey'; columns: ['owner_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] },
          { foreignKeyName: 'aircraft_rentals_aircraft_id_fkey'; columns: ['aircraft_id']; referencedRelation: 'aircraft'; referencedColumns: ['id'] }
        ];
      };
      support_tickets: {
        Row: {
          id: string;
          user_id: string | null;
          email: string | null;
          subject: string;
          message: string;
          is_emergency: boolean;
          status: Database['public']['Enums']['ticket_status'];
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id?: string | null;
          email?: string | null;
          subject: string;
          message: string;
          is_emergency?: boolean;
          status?: Database['public']['Enums']['ticket_status'];
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string | null;
          email?: string | null;
          subject?: string;
          message?: string;
          is_emergency?: boolean;
          status?: Database['public']['Enums']['ticket_status'];
          created_at?: string;
        };
        Relationships: [
          { foreignKeyName: 'support_tickets_user_id_fkey'; columns: ['user_id']; referencedRelation: 'profiles'; referencedColumns: ['id'] }
        ];
      };
    };
    Views: { [_ in never]: never };
    Functions: {
      is_verified_commercial_pilot: {
        Args: { uid: string };
        Returns: boolean;
      };
    };
    Enums: {
      user_role: 'passenger' | 'pilot' | 'both';
      license_type: 'private' | 'commercial';
      flight_status: 'open' | 'full' | 'completed' | 'cancelled';
      request_status: 'open' | 'accepted' | 'cancelled' | 'completed';
      booking_status: 'reserved' | 'paid' | 'flown' | 'cancelled' | 'no_show';
      ticket_status: 'open' | 'in_progress' | 'resolved' | 'closed';
    };
    CompositeTypes: { [_ in never]: never };
  };
};

// =============================================================================
// Convenience aliases — usar en el código de la app en lugar de los tipos full.
// =============================================================================

export type Profile         = Database['public']['Tables']['profiles']['Row'];
export type PilotCredential = Database['public']['Tables']['pilot_credentials']['Row'];
export type Aircraft        = Database['public']['Tables']['aircraft']['Row'];
export type Flight          = Database['public']['Tables']['flights']['Row'];
export type FlightRequest   = Database['public']['Tables']['flight_requests']['Row'];
export type Booking         = Database['public']['Tables']['bookings']['Row'];
export type Rating          = Database['public']['Tables']['ratings']['Row'];
export type AircraftRental  = Database['public']['Tables']['aircraft_rentals']['Row'];
export type SupportTicket   = Database['public']['Tables']['support_tickets']['Row'];

export type UserRole      = Database['public']['Enums']['user_role'];
export type LicenseType   = Database['public']['Enums']['license_type'];
export type FlightStatus  = Database['public']['Enums']['flight_status'];
export type RequestStatus = Database['public']['Enums']['request_status'];
export type BookingStatus = Database['public']['Enums']['booking_status'];
export type TicketStatus  = Database['public']['Enums']['ticket_status'];
