-- User-requested illustrative values for raw beef tenderloin, per 100 g.
-- These are mock values, not provider-returned nutrition.
update public.products set serving_size='100 g', nutrition_source='mock',
 nutrition_source_url=null,
 nutrients='{"proteinG":21,"carbsG":0,"sugarsG":0,"caloriesKcal":148,"fatG":7,"saturatedFatG":2.8,"fiberG":0,"sodiumMg":50,"cholesterolMg":60,"potassiumMg":320,"calciumMg":5,"ironMg":2.2}'::jsonb
where id='ingredient-23372' and name='beef tenderloin' and barcode is null
 and (nutrition_source is null or nutrition_source='unavailable');
