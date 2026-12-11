-- Krytreee Production migration consistency checks (READ ONLY)
-- Run this exact script once before and once after the three migrations.
-- Change only phase_label from PRE_MIGRATION to POST_MIGRATION between runs.
-- It returns counts and hashes only; it does not expose order, address, email,
-- PayPal identifiers, or raw webhook payloads.

WITH run AS (
  SELECT 'PRE_MIGRATION'::text AS phase_label
), order_rows AS (
  SELECT
    o.internal_order_id,
    jsonb_build_array(
      o.internal_order_id,
      o.payment_status,
      o.paypal_order_id,
      o.capture_id,
      o.item_subtotal::text,
      o.shipping_amount::text,
      o.total_amount::text,
      o.currency,
      o.paypal_capture_amount::text,
      o.paypal_capture_currency,
      to_char(o.created_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      to_char(o.updated_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"')
    ) AS canonical_row
  FROM public.orders AS o
), order_summary AS (
  SELECT
    count(*)::bigint AS order_count,
    md5(coalesce(jsonb_agg(canonical_row ORDER BY internal_order_id)::text, '[]')) AS order_hash
  FROM order_rows
), order_status AS (
  SELECT coalesce(jsonb_object_agg(payment_status, n ORDER BY payment_status), '{}'::jsonb) AS status_counts
  FROM (
    SELECT coalesce(payment_status, '<NULL>') AS payment_status, count(*)::bigint AS n
    FROM public.orders
    GROUP BY coalesce(payment_status, '<NULL>')
  ) s
)
SELECT run.phase_label, order_summary.order_count, order_status.status_counts,
       order_summary.order_hash
FROM run, order_summary, order_status;

WITH run AS (
  SELECT 'PRE_MIGRATION'::text AS phase_label
), event_rows AS (
  SELECT
    e.paypal_event_id,
    e.processed_at,
    jsonb_build_array(
      e.paypal_event_id,
      e.event_type,
      e.resource_id,
      to_char(e.processed_at AT TIME ZONE 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS.US"Z"'),
      e.raw_payload_json
    ) AS canonical_row
  FROM public.paypal_webhook_events AS e
), event_summary AS (
  SELECT
    count(*)::bigint AS webhook_count,
    count(*) FILTER (WHERE processed_at IS NOT NULL)::bigint AS processed_count,
    md5(coalesce(jsonb_agg(canonical_row ORDER BY paypal_event_id)::text, '[]')) AS webhook_hash
  FROM event_rows
), event_types AS (
  SELECT coalesce(jsonb_object_agg(event_type, n ORDER BY event_type), '{}'::jsonb) AS event_type_counts
  FROM (
    SELECT coalesce(event_type, '<NULL>') AS event_type, count(*)::bigint AS n
    FROM public.paypal_webhook_events
    GROUP BY coalesce(event_type, '<NULL>')
  ) s
)
SELECT run.phase_label, event_summary.webhook_count, event_summary.processed_count,
       event_types.event_type_counts, event_summary.webhook_hash
FROM run, event_summary, event_types;

-- Stable, non-PII compatibility facts for the legacy schema.
SELECT
  current_database() AS database_name,
  current_setting('server_version') AS postgres_version,
  to_regclass('public.orders') IS NOT NULL AS orders_exists,
  to_regclass('public.paypal_webhook_events') IS NOT NULL AS webhook_events_exists,
  to_regclass('public.payment_facts') IS NOT NULL AS payment_facts_exists,
  (SELECT count(*) FROM public.orders) AS order_count,
  (SELECT count(*) FROM public.paypal_webhook_events) AS webhook_count;

-- Migration object inventory. A pre-run result should show ABSENT for new
-- objects; a post-run result should show PRESENT. No table/column is referenced
-- directly, so this query remains executable before migration.
WITH expected(table_name, column_name) AS (
  VALUES
    ('orders','snapshot_version'),('orders','catalog_version'),('orders','product_id'),
    ('orders','variant_id'),('orders','sku'),('orders','variant_option'),
    ('orders','variant_label'),('orders','unit_price'),('orders','shipping_first_item'),
    ('orders','shipping_additional_item'),('orders','paypal_environment'),
    ('orders','checkout_request_id'),('orders','checkout_owner_hash'),
    ('orders','request_fingerprint'),('orders','create_request_id'),
    ('orders','capture_request_id'),('orders','create_started_at'),
    ('orders','capture_started_at'),('orders','approval_url'),('orders','operation_kind'),
    ('orders','operation_token'),('orders','operation_lease_until'),
    ('orders','fulfillment_status'),('orders','verification_passed'),('orders','last_error_code'),
    ('paypal_webhook_events','processing_status'),('paypal_webhook_events','received_at'),
    ('paypal_webhook_events','environment'),('paypal_webhook_events','capture_id'),
    ('paypal_webhook_events','event_token'),('paypal_webhook_events','event_lease_until'),
    ('paypal_webhook_events','last_error_code')
)
SELECT e.table_name, e.column_name,
       CASE WHEN c.column_name IS NULL THEN 'ABSENT' ELSE 'PRESENT' END AS state
FROM expected e
LEFT JOIN information_schema.columns c
  ON c.table_schema='public' AND c.table_name=e.table_name AND c.column_name=e.column_name
ORDER BY e.table_name, e.column_name;

WITH expected(object_name, object_kind) AS (
  VALUES
    ('orders_checkout_request_uidx','INDEX'),('orders_create_request_uidx','INDEX'),
    ('orders_capture_request_uidx','INDEX'),('orders_variant_idx','INDEX'),
    ('orders_sku_idx','INDEX'),('payment_facts_order_idx','INDEX'),
    ('payment_facts_capture_idx','INDEX'),('payment_events_recovery_idx','INDEX'),
    ('orders_v2_complete_ck','CONSTRAINT'),('orders_operation_ck','CONSTRAINT'),
    ('orders_fulfillment_ck','CONSTRAINT'),('payment_events_status_ck','CONSTRAINT'),
    ('payment_snapshot_guard','FUNCTION/TRIGGER'),('payment_fact_guard','FUNCTION/TRIGGER'),
    ('payment_reserve','FUNCTION'),('payment_claim','FUNCTION'),('payment_apply','FUNCTION'),
    ('payment_receive_event','FUNCTION'),('payment_event_result','FUNCTION')
), actual AS (
  SELECT c.relname, 'INDEX' FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
  WHERE n.nspname='public' AND c.relkind='i'
  UNION ALL
  SELECT conname, 'CONSTRAINT' FROM pg_constraint c JOIN pg_namespace n ON n.oid=c.connamespace
  WHERE n.nspname='public'
  UNION ALL
  SELECT p.proname, 'FUNCTION' FROM pg_proc p JOIN pg_namespace n ON n.oid=p.pronamespace
  WHERE n.nspname='public'
)
SELECT e.object_kind, e.object_name,
       'STRUCTURAL_PRESENCE_ONLY' AS verification_scope,
       CASE WHEN EXISTS (SELECT 1 FROM actual a WHERE a.relname=e.object_name)
            THEN 'PRESENT' ELSE 'ABSENT' END AS state
FROM expected e
ORDER BY e.object_kind, e.object_name;

SELECT t.tgname AS trigger_name, c.relname AS table_name,
       'STRUCTURAL_PRESENCE_ONLY' AS verification_scope,
       CASE WHEN t.tgenabled='D' THEN 'DISABLED' ELSE 'ENABLED' END AS state
FROM pg_trigger t
JOIN pg_class c ON c.oid=t.tgrelid
JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND NOT t.tgisinternal
  AND t.tgname IN ('payment_snapshot_guard','payment_fact_guard')
ORDER BY t.tgname;

SELECT c.relname AS table_name, c.relrowsecurity AS rls_enabled
       , 'STRUCTURAL_FLAG_ONLY' AS verification_scope
FROM pg_class c JOIN pg_namespace n ON n.oid=c.relnamespace
WHERE n.nspname='public' AND c.relname IN ('orders','paypal_webhook_events','payment_facts')
ORDER BY c.relname;

-- RPC definitions and explicit ACL metadata are inventory checks only. They do
-- not prove that a caller can execute the function, that RLS blocks anon/auth,
-- or that business invariants hold. Those require separate role-based tests.
SELECT p.proname AS rpc_name,
       pg_get_function_identity_arguments(p.oid) AS arguments,
       p.proacl IS NOT NULL AS has_explicit_acl,
       'DEFINITION_AND_ACL_INVENTORY_ONLY' AS verification_scope
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public'
  AND p.proname IN (
    'payment_reserve', 'payment_claim', 'payment_apply',
    'payment_receive_event', 'payment_event_result'
  )
ORDER BY p.proname, arguments;

SELECT schemaname, tablename, policyname,
       'POLICY_INVENTORY_ONLY' AS verification_scope
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('orders', 'paypal_webhook_events', 'payment_facts')
ORDER BY tablename, policyname;

-- Compare the two hash rows and the count/status rows from PRE_MIGRATION and
-- POST_MIGRATION externally. Identical legacy hashes/counts mean the migration
-- did not rewrite historical order or webhook data.
