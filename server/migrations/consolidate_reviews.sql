-- Add customer_name to customer_feedback if not exists
ALTER TABLE customer_feedback ADD COLUMN IF NOT EXISTS customer_name text;

-- Migrate data from customer_reviews to customer_feedback if table exists
DO $$
BEGIN
  IF EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'customer_reviews') THEN
    INSERT INTO customer_feedback (order_id, customer_name, rating, comment, created_at)
    SELECT order_id, customer_name, rating, comment, created_at
    FROM customer_reviews cr
    WHERE NOT EXISTS (
      SELECT 1 FROM customer_feedback cf WHERE cf.order_id = cr.order_id
    );
  END IF;
END $$;

-- Drop customer_reviews table
DROP TABLE IF EXISTS customer_reviews;
