-- =====================================================
-- SHOP ITEMS AND USER PURCHASES POLICIES
-- =====================================================

-- Shop items are viewable by everyone (only active items)
CREATE POLICY "Shop items are viewable by everyone" ON public.shop_items
  FOR SELECT USING (is_active = true);

-- Users can view own purchases
CREATE POLICY "Users can view own purchases" ON public.user_purchases
  FOR SELECT USING (auth.uid() = user_id);

-- Users can make purchases
CREATE POLICY "Users can make purchases" ON public.user_purchases
  FOR INSERT WITH CHECK (auth.uid() = user_id);
