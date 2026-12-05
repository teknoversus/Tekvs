-- AirPods Pro (2. Nesil) (h17): "Renk" alanında yanlışlıkla IP54 yazıyordu.
-- Su dayanımı zaten "Su/Ter Direnci" ve "Su Geçirmezlik" alanlarında var. Apple'ın resmî rengi: Beyaz.
update products
set specs = jsonb_set(specs::jsonb, '{Renk}', '"Beyaz"')
where id = 'h17' and specs::jsonb->>'Renk' = 'IP54';
