-- =============================================================================
-- AirLink — Seed de datos demo
--
-- Se ejecuta automáticamente con `supabase db reset`.
--
-- Crea:
--   - 3 pilotos (Carlos / Beatriz / Gabriel — éste último con licencia COMERCIAL)
--   - 5 pasajeros
--   - 4 aviones
--   - 8 vuelos publicados (fechas relativas a now() para que siempre sean futuras)
--   - 3 alquileres
--   - 2 reservas demo + 1 pedido de pasajero abierto
--
-- Login local de cualquier usuario: password = `demo1234`
--
-- NOTA: insertar directamente en auth.users solo funciona local. Para Cloud
--   usá `supabase admin createUser` o el dashboard.
-- =============================================================================

-- Limpieza por si se corre dos veces sin reset (idempotente).
truncate table public.profiles cascade;
delete from auth.identities where provider = 'email' and provider_id like '%@airlink.demo';
delete from auth.users where email like '%@airlink.demo';

-- -----------------------------------------------------------------------------
-- auth.users + auth.identities  (login local con password = 'demo1234')
-- -----------------------------------------------------------------------------

-- Helper: inserta un usuario + identidad en una sola llamada.
create or replace function pg_temp.seed_user(
  user_id   uuid,
  email     text,
  full_name text,
  avatar    text default null
) returns void
language plpgsql
as $$
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password,
    email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
    created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000',
    user_id,
    'authenticated', 'authenticated',
    email,
    crypt('demo1234', gen_salt('bf')),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    jsonb_build_object('full_name', full_name, 'avatar_url', avatar),
    now(), now(),
    '', '', '', ''
  );

  insert into auth.identities (
    id, user_id, provider_id, identity_data, provider,
    last_sign_in_at, created_at, updated_at
  ) values (
    gen_random_uuid(),
    user_id,
    email,
    jsonb_build_object('sub', user_id::text, 'email', email),
    'email',
    now(), now(), now()
  );
end;
$$;

select pg_temp.seed_user('11111111-1111-1111-1111-111111111111', 'carlos@airlink.demo',   'Carlos Alpha');
select pg_temp.seed_user('22222222-2222-2222-2222-222222222222', 'beatriz@airlink.demo',  'Beatriz Beta');
select pg_temp.seed_user('33333333-3333-3333-3333-333333333333', 'gabriel@airlink.demo',  'Gabriel Gamma');
select pg_temp.seed_user('44444444-4444-4444-4444-444444444444', 'mariana@airlink.demo',  'Mariana Rivas');
select pg_temp.seed_user('55555555-5555-5555-5555-555555555555', 'lucas@airlink.demo',    'Lucas Pereyra');
select pg_temp.seed_user('66666666-6666-6666-6666-666666666666', 'sofia@airlink.demo',    'Sofía Méndez');
select pg_temp.seed_user('77777777-7777-7777-7777-777777777777', 'tomas@airlink.demo',    'Tomás Linares');
select pg_temp.seed_user('88888888-8888-8888-8888-888888888888', 'valentina@airlink.demo','Valentina Costa');

-- -----------------------------------------------------------------------------
-- profiles  (handle_new_user() ya las creó; acá completamos los datos)
-- -----------------------------------------------------------------------------

update public.profiles set
  dni               = '20111111',
  phone             = '+54 11 5555-1111',
  role              = 'pilot',
  rating_avg        = 4.80,
  rating_count      = 12,
  completed_flights = 15,
  terms_accepted_at = now() - interval '30 days',
  onboarded_at      = now() - interval '30 days'
where id = '11111111-1111-1111-1111-111111111111';

update public.profiles set
  dni               = '22222222',
  phone             = '+54 11 5555-2222',
  role              = 'pilot',
  rating_avg        = 4.65,
  rating_count      = 8,
  completed_flights = 9,
  terms_accepted_at = now() - interval '25 days',
  onboarded_at      = now() - interval '25 days'
where id = '22222222-2222-2222-2222-222222222222';

update public.profiles set
  dni               = '33333333',
  phone             = '+54 11 5555-3333',
  role              = 'both',
  rating_avg        = 4.92,
  rating_count      = 27,
  completed_flights = 41,
  terms_accepted_at = now() - interval '60 days',
  onboarded_at      = now() - interval '60 days'
where id = '33333333-3333-3333-3333-333333333333';

update public.profiles set
  dni = '44444444', phone = '+54 11 5555-4444', role = 'passenger',
  rating_avg = 5.00, rating_count = 3, completed_flights = 4,
  terms_accepted_at = now() - interval '20 days',
  onboarded_at      = now() - interval '20 days'
where id = '44444444-4444-4444-4444-444444444444';

update public.profiles set
  dni = '55555555', phone = '+54 11 5555-5555', role = 'passenger',
  rating_avg = 4.50, rating_count = 2, completed_flights = 2,
  terms_accepted_at = now() - interval '15 days',
  onboarded_at      = now() - interval '15 days'
where id = '55555555-5555-5555-5555-555555555555';

update public.profiles set
  dni = '66666666', phone = '+54 11 5555-6666', role = 'passenger',
  completed_flights = 1,
  terms_accepted_at = now() - interval '10 days',
  onboarded_at      = now() - interval '10 days'
where id = '66666666-6666-6666-6666-666666666666';

update public.profiles set
  dni = '77777777', phone = '+54 11 5555-7777', role = 'passenger',
  terms_accepted_at = now() - interval '5 days',
  onboarded_at      = now() - interval '5 days'
where id = '77777777-7777-7777-7777-777777777777';

update public.profiles set
  dni = '88888888', phone = '+54 11 5555-8888', role = 'passenger',
  terms_accepted_at = now() - interval '2 days',
  onboarded_at      = now() - interval '2 days'
where id = '88888888-8888-8888-8888-888888888888';

-- -----------------------------------------------------------------------------
-- pilot_credentials  (Gabriel es el único con licencia comercial verificada)
-- -----------------------------------------------------------------------------

insert into public.pilot_credentials (user_id, license_type, license_number, license_expiry, verified, verified_at) values
  ('11111111-1111-1111-1111-111111111111', 'private',    'PPA-12345', current_date + interval '2 years', true, now() - interval '30 days'),
  ('22222222-2222-2222-2222-222222222222', 'private',    'PPA-23456', current_date + interval '3 years', true, now() - interval '25 days'),
  ('33333333-3333-3333-3333-333333333333', 'commercial', 'CPL-34567', current_date + interval '1 year',  true, now() - interval '60 days');

-- -----------------------------------------------------------------------------
-- aircraft
-- -----------------------------------------------------------------------------

insert into public.aircraft (id, owner_id, model, registration, seats, hourly_cost, base_airport) values
  ('a0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Cessna 172',   'LV-CTA', 4, 95000.00,  'Aeroparque (AEP)'),
  ('a0000002-0000-0000-0000-000000000002', '22222222-2222-2222-2222-222222222222', 'Piper PA-28',  'LV-PBE', 4, 105000.00, 'San Fernando (FDO)'),
  ('a0000003-0000-0000-0000-000000000003', '33333333-3333-3333-3333-333333333333', 'Cessna 182',   'LV-GMA', 4, 135000.00, 'Aeroparque (AEP)'),
  ('a0000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Cessna 152',   'LV-CTB', 2, 65000.00,  'Morón (MOR)');

-- -----------------------------------------------------------------------------
-- flights  (8 vuelos futuros — fechas relativas a now())
-- -----------------------------------------------------------------------------

insert into public.flights (id, pilot_id, aircraft_id, origin, destination, departure_at, seats_total, seats_available, price_per_seat, status, notes) values
  ('f0000001-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'a0000001-0000-0000-0000-000000000001',
   'Aeroparque (AEP)', 'Mar del Plata (MDP)', now() + interval '3 days' + interval '8 hours',  3, 3, 28000.00, 'open',
   'Vuelo matutino. Salida 8 AM, llegada estimada 10 AM. Compartimos el costo entre todos.'),

  ('f0000002-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'a0000003-0000-0000-0000-000000000003',
   'Aeroparque (AEP)', 'San Carlos de Bariloche (BRC)', now() + interval '5 days' + interval '7 hours',  3, 3, 95000.00, 'open',
   'Vuelo comercial verificado. Trayecto 4hs aprox con escala técnica en Trelew si es necesario.'),

  ('f0000003-0000-0000-0000-000000000003', '22222222-2222-2222-2222-222222222222', 'a0000002-0000-0000-0000-000000000002',
   'San Fernando (FDO)', 'Mendoza (MDZ)', now() + interval '7 days' + interval '9 hours',  3, 3, 55000.00, 'open',
   'Cruzamos la pampa. Asientos limitados.'),

  ('f0000004-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'a0000001-0000-0000-0000-000000000001',
   'Aeroparque (AEP)', 'Córdoba (COR)', now() + interval '4 days' + interval '14 hours', 3, 3, 32000.00, 'open',
   'Vuelo de tarde. Excelente para escapadas de fin de semana.'),

  ('f0000005-0000-0000-0000-000000000005', '33333333-3333-3333-3333-333333333333', 'a0000003-0000-0000-0000-000000000003',
   'Córdoba (COR)', 'Salta (SLA)', now() + interval '10 days' + interval '10 hours', 3, 3, 48000.00, 'open',
   'Norte argentino. Vistas espectaculares.'),

  ('f0000006-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'a0000001-0000-0000-0000-000000000001',
   'Mar del Plata (MDP)', 'Aeroparque (AEP)', now() + interval '6 days' + interval '17 hours', 3, 3, 28000.00, 'open',
   'Vuelta del fin de semana. Volvemos al atardecer.'),

  ('f0000007-0000-0000-0000-000000000007', '22222222-2222-2222-2222-222222222222', 'a0000002-0000-0000-0000-000000000002',
   'San Fernando (FDO)', 'Rosario (ROS)', now() + interval '2 days' + interval '11 hours', 3, 3, 18000.00, 'open',
   'Vuelo corto, ideal para conocer la aviación recreativa.'),

  ('f0000008-0000-0000-0000-000000000008', '33333333-3333-3333-3333-333333333333', 'a0000003-0000-0000-0000-000000000003',
   'Mendoza (MDZ)', 'San Carlos de Bariloche (BRC)', now() + interval '14 days' + interval '8 hours', 3, 3, 72000.00, 'open',
   'Cruzando Patagonia norte. Reserva con anticipación.');

-- -----------------------------------------------------------------------------
-- bookings demo  (Mariana ya reservó en el vuelo a Córdoba, Lucas en el vuelo a Rosario)
-- -----------------------------------------------------------------------------

-- El trigger on_booking_inserted decrementa seats_available y marca 'full' si llega a cero.
-- Por eso los flights de arriba arrancan con seats_available = seats_total.
insert into public.bookings (id, flight_id, passenger_id, seat_number, status, payment_simulated_at) values
  ('b0000001-0000-0000-0000-000000000001', 'f0000004-0000-0000-0000-000000000004', '44444444-4444-4444-4444-444444444444', 1, 'paid', now() - interval '1 day'),
  ('b0000002-0000-0000-0000-000000000002', 'f0000007-0000-0000-0000-000000000007', '55555555-5555-5555-5555-555555555555', 1, 'paid', now() - interval '2 hours'),
  ('b0000003-0000-0000-0000-000000000003', 'f0000007-0000-0000-0000-000000000007', '66666666-6666-6666-6666-666666666666', 2, 'reserved', null);

-- -----------------------------------------------------------------------------
-- flight_requests  (un pedido abierto de pasajero que requiere piloto comercial)
-- -----------------------------------------------------------------------------

insert into public.flight_requests (id, passenger_id, origin, destination, desired_date, offered_amount, status, requires_commercial, notes) values
  ('e0000001-0000-0000-0000-000000000001', '77777777-7777-7777-7777-777777777777',
   'Aeroparque (AEP)', 'Ushuaia (USH)', current_date + interval '20 days', 350000.00, 'open', true,
   'Necesito vuelo para una emergencia familiar. Pago bien si tienen disponibilidad.'),
  ('e0000002-0000-0000-0000-000000000002', '88888888-8888-8888-8888-888888888888',
   'Aeroparque (AEP)', 'Iguazú (IGR)', current_date + interval '15 days', 180000.00, 'open', false,
   'Vacaciones cortas. Flexible con horarios.');

-- -----------------------------------------------------------------------------
-- aircraft_rentals  (3 aviones en marketplace de alquiler)
-- -----------------------------------------------------------------------------

insert into public.aircraft_rentals (owner_id, aircraft_id, hourly_price, daily_price, location, available, notes) values
  ('11111111-1111-1111-1111-111111111111', 'a0000004-0000-0000-0000-000000000004',  75000.00, 450000.00, 'Aeródromo de Morón',     true, 'Cessna 152 ideal para instrucción y vuelos cortos.'),
  ('22222222-2222-2222-2222-222222222222', 'a0000002-0000-0000-0000-000000000002', 120000.00, null,      'Aeroclub San Fernando',  true, 'Piper PA-28 disponible fines de semana.'),
  ('33333333-3333-3333-3333-333333333333', 'a0000003-0000-0000-0000-000000000003', null,     950000.00,  'Aeroparque (AEP)',       true, 'Cessna 182 con instructor incluido si lo necesitás.');

-- -----------------------------------------------------------------------------
-- support_tickets  (1 ticket de ejemplo)
-- -----------------------------------------------------------------------------

insert into public.support_tickets (user_id, subject, message, is_emergency, status) values
  ('44444444-4444-4444-4444-444444444444',
   'Consulta sobre forma de pago',
   '¿Puedo pagar la reserva con transferencia bancaria? Gracias.',
   false, 'open');
