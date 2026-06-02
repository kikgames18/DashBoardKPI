-- Update existing KPI targets with wider warning/critical gap
UPDATE kpi_targets SET critical_threshold = 0.55, updated_at = now()
WHERE critical_threshold = 0.85;
