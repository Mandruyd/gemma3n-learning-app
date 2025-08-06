-- =====================================================
-- USER PURCHASES TABLE
-- =====================================================
-- Tracks user purchases from the shop

CREATE TABLE IF NOT EXISTS public.user_purchases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  item_id UUID REFERENCES public.shop_items(id) NOT NULL,
  purchase_type TEXT NOT NULL, -- 'gems', 'money'
  amount_paid DECIMAL(10,2),
  gems_spent INTEGER,
  purchased_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  expires_at TIMESTAMP WITH TIME ZONE,
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_user_purchases_user ON public.user_purchases(user_id);
CREATE INDEX IF NOT EXISTS idx_user_purchases_item ON public.user_purchases(item_id);
CREATE INDEX IF NOT EXISTS idx_user_purchases_date ON public.user_purchases(purchased_at DESC);

-- Enable RLS
ALTER TABLE public.user_purchases ENABLE ROW LEVEL SECURITY;

-- Add comment
COMMENT ON TABLE public.user_purchases IS 'Tracks all user purchases from the shop';
