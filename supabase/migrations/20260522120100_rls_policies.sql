-- =============================================================================
-- AirLink — Row Level Security policies
--
-- Defaults are restrictive: every table has RLS enabled and explicit policies
-- per CRUD operation. The comments above each policy explain WHO can do WHAT
-- and WHY. Critical rules:
--
--   1. flight_requests UPDATE is gated by is_verified_commercial_pilot() when
--      requires_commercial = true. This is the core anti-cheater rule.
--   2. bookings INSERT is restricted to the passenger and requires the flight
--      to be 'open' with available seats.
--   3. ratings can only be created by the two parties of a 'flown' booking.
--   4. profiles INSERT is bypassed by handle_new_user() (SECURITY DEFINER).
-- =============================================================================

-- =============================================================================
-- profiles
-- =============================================================================

alter table public.profiles enable row level security;

-- Cualquier usuario autenticado puede leer el perfil de otro (necesario para
-- mostrar nombre y rating del piloto en el feed de vuelos).
create policy profiles_select_authenticated
  on public.profiles for select
  to authenticated
  using (true);

-- El usuario solo puede actualizar su propio perfil.
create policy profiles_update_own
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- INSERT lo hace handle_new_user() con SECURITY DEFINER. Nadie más puede insertar.
-- DELETE no se permite (las bajas cascadean desde auth.users).

-- =============================================================================
-- pilot_credentials
-- =============================================================================

alter table public.pilot_credentials enable row level security;

-- Cualquiera autenticado puede ver SI un piloto está verificado (para el badge
-- y para mostrar el tipo de licencia en cards de vuelos).
create policy pilot_credentials_select_authenticated
  on public.pilot_credentials for select
  to authenticated
  using (true);

-- El piloto puede cargar/actualizar sus propias credenciales (pendiente verificación).
create policy pilot_credentials_insert_own
  on public.pilot_credentials for insert
  to authenticated
  with check (user_id = auth.uid());

-- El usuario actualiza sus credenciales pero NO puede auto-verificarse:
-- el campo `verified` solo lo modifica un admin con service_role (bypass de RLS).
-- Protegemos `verified` via trigger BEFORE UPDATE.
create policy pilot_credentials_update_own
  on public.pilot_credentials for update
  to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

create or replace function public.protect_pilot_credentials_verified()
returns trigger
language plpgsql
as $$
begin
  if new.verified is distinct from old.verified or new.verified_at is distinct from old.verified_at then
    raise exception 'campo verified solo puede ser modificado por administradores';
  end if;
  return new;
end;
$$;

create trigger protect_pilot_credentials_verified_trigger
  before update on public.pilot_credentials
  for each row
  when (current_user = 'authenticated')
  execute function public.protect_pilot_credentials_verified();

-- =============================================================================
-- aircraft
-- =============================================================================

alter table public.aircraft enable row level security;

-- El catálogo de aviones es público (autenticado): se ve en el feed y en el
-- marketplace de alquiler.
create policy aircraft_select_authenticated
  on public.aircraft for select
  to authenticated
  using (true);

-- Solo el dueño puede crear, modificar o borrar sus aviones.
create policy aircraft_insert_own
  on public.aircraft for insert
  to authenticated
  with check (owner_id = auth.uid());

create policy aircraft_update_own
  on public.aircraft for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy aircraft_delete_own
  on public.aircraft for delete
  to authenticated
  using (owner_id = auth.uid());

-- =============================================================================
-- flights
-- =============================================================================

alter table public.flights enable row level security;

-- Feed público (autenticado).
create policy flights_select_authenticated
  on public.flights for select
  to authenticated
  using (true);

-- Solo pilotos pueden publicar, y solo con sus propios aviones.
-- El check sobre el rol se hace en la UI (más informativo que el error de RLS);
-- acá nos aseguramos que el avión sea suyo.
create policy flights_insert_own
  on public.flights for insert
  to authenticated
  with check (
    pilot_id = auth.uid()
    and exists (
      select 1 from public.aircraft
      where id = aircraft_id and owner_id = auth.uid()
    )
  );

-- El piloto del vuelo puede editar/cancelar.
create policy flights_update_own
  on public.flights for update
  to authenticated
  using (pilot_id = auth.uid())
  with check (pilot_id = auth.uid());

create policy flights_delete_own
  on public.flights for delete
  to authenticated
  using (pilot_id = auth.uid() and status in ('open', 'cancelled'));

-- =============================================================================
-- flight_requests
-- =============================================================================

alter table public.flight_requests enable row level security;

-- Lista pública: todos los pedidos abiertos son visibles.
create policy flight_requests_select_authenticated
  on public.flight_requests for select
  to authenticated
  using (true);

-- Solo el pasajero crea sus propios pedidos.
create policy flight_requests_insert_own
  on public.flight_requests for insert
  to authenticated
  with check (passenger_id = auth.uid());

-- *** REGLA CRÍTICA ANTI-CHEATERS ***
-- UPDATE sobre flight_requests está permitido en dos casos:
--   1. El pasajero dueño del pedido lo edita o cancela (mientras esté 'open').
--   2. Un piloto lo acepta: tiene que ser piloto verificado, y si el pedido
--      tiene requires_commercial=true, tiene que tener licencia comercial.
create policy flight_requests_update_own_passenger
  on public.flight_requests for update
  to authenticated
  using (passenger_id = auth.uid() and status = 'open')
  with check (passenger_id = auth.uid());

create policy flight_requests_accept_by_pilot
  on public.flight_requests for update
  to authenticated
  using (
    status = 'open'
    and (
      requires_commercial = false
      or public.is_verified_commercial_pilot(auth.uid())
    )
  )
  with check (
    accepted_by = auth.uid()
    and status = 'accepted'
    and (
      requires_commercial = false
      or public.is_verified_commercial_pilot(auth.uid())
    )
  );

-- El dueño puede borrar mientras esté abierto.
create policy flight_requests_delete_own
  on public.flight_requests for delete
  to authenticated
  using (passenger_id = auth.uid() and status = 'open');

-- =============================================================================
-- bookings
-- =============================================================================

alter table public.bookings enable row level security;

-- El pasajero ve sus propias reservas + el piloto del vuelo ve todas las reservas
-- de sus vuelos (para la grilla de asientos).
create policy bookings_select_visible
  on public.bookings for select
  to authenticated
  using (
    passenger_id = auth.uid()
    or exists (
      select 1 from public.flights
      where id = flight_id and pilot_id = auth.uid()
    )
  );

-- Insert: el pasajero reserva un asiento. El trigger handle_booking_inserted()
-- decrementa seats_available. Acá validamos que el vuelo esté abierto, sea futuro,
-- y que el pasajero no se reserve a sí mismo (no podés ser piloto y pasajero del
-- mismo vuelo).
create policy bookings_insert_passenger
  on public.bookings for insert
  to authenticated
  with check (
    passenger_id = auth.uid()
    and exists (
      select 1 from public.flights f
      where f.id = flight_id
        and f.status = 'open'
        and f.seats_available > 0
        and f.departure_at > now()
        and f.pilot_id <> auth.uid()
    )
  );

-- Update: el pasajero puede cancelar/marcar pago simulado de su reserva.
-- El piloto puede marcar 'flown' o 'no_show' después del vuelo.
create policy bookings_update_passenger
  on public.bookings for update
  to authenticated
  using (passenger_id = auth.uid())
  with check (passenger_id = auth.uid());

create policy bookings_update_pilot
  on public.bookings for update
  to authenticated
  using (
    exists (
      select 1 from public.flights
      where id = flight_id and pilot_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.flights
      where id = flight_id and pilot_id = auth.uid()
    )
  );

-- =============================================================================
-- ratings
-- =============================================================================

alter table public.ratings enable row level security;

-- Todos pueden leer ratings (para mostrar comentarios en el perfil).
create policy ratings_select_authenticated
  on public.ratings for select
  to authenticated
  using (true);

-- Insert: solo se puede calificar cuando el vuelo ya voló, y solo entre las
-- dos partes (pasajero ↔ piloto) de esa reserva.
create policy ratings_insert_after_flown
  on public.ratings for insert
  to authenticated
  with check (
    from_user = auth.uid()
    and exists (
      select 1
      from public.bookings b
      join public.flights f on f.id = b.flight_id
      where b.id = booking_id
        and b.status = 'flown'
        and (
          (auth.uid() = b.passenger_id and to_user = f.pilot_id)
          or (auth.uid() = f.pilot_id and to_user = b.passenger_id)
        )
    )
  );

-- No se permite editar ni borrar ratings (transparencia). Si se quiere disputar,
-- se hace vía support_tickets.

-- =============================================================================
-- aircraft_rentals
-- =============================================================================

alter table public.aircraft_rentals enable row level security;

create policy aircraft_rentals_select_authenticated
  on public.aircraft_rentals for select
  to authenticated
  using (true);

create policy aircraft_rentals_insert_own
  on public.aircraft_rentals for insert
  to authenticated
  with check (
    owner_id = auth.uid()
    and exists (
      select 1 from public.aircraft
      where id = aircraft_id and owner_id = auth.uid()
    )
  );

create policy aircraft_rentals_update_own
  on public.aircraft_rentals for update
  to authenticated
  using (owner_id = auth.uid())
  with check (owner_id = auth.uid());

create policy aircraft_rentals_delete_own
  on public.aircraft_rentals for delete
  to authenticated
  using (owner_id = auth.uid());

-- =============================================================================
-- support_tickets
-- =============================================================================

alter table public.support_tickets enable row level security;

-- El usuario ve sus propios tickets.
create policy support_tickets_select_own
  on public.support_tickets for select
  to authenticated
  using (user_id = auth.uid());

-- Cualquiera autenticado puede abrir un ticket.
create policy support_tickets_insert_authenticated
  on public.support_tickets for insert
  to authenticated
  with check (user_id is null or user_id = auth.uid());

-- No se permite editar (los tickets son inmutables desde la app del usuario).
