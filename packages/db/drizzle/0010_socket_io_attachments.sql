-- Socket.IO Postgres adapter payload storage for packets above PostgreSQL's
-- NOTIFY payload limit. The runtime role can maintain rows but cannot create
-- or alter schema objects. Local development databases do not define nexus_app,
-- so the grants are applied only when that Neon runtime role exists.
CREATE TABLE IF NOT EXISTS public.socket_io_attachments (
  id bigserial UNIQUE,
  created_at timestamptz DEFAULT NOW(),
  payload bytea
);

DO $$
BEGIN
  IF EXISTS (
    SELECT 1
    FROM pg_catalog.pg_roles
    WHERE rolname = 'nexus_app'
  ) THEN
    EXECUTE 'GRANT SELECT, INSERT, DELETE ON TABLE public.socket_io_attachments TO nexus_app';
    EXECUTE 'GRANT USAGE, SELECT ON SEQUENCE public.socket_io_attachments_id_seq TO nexus_app';
  END IF;
END
$$;
