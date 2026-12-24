-- 25 Aralık 2026: TV, telefon ve tablet fiyat tazelemesi (Akakçe en düşük fiyat, 24 Aralık 2026)
begin;
update products p set specs = p.specs || jsonb_build_object('Fiyat (₺)', v.f, 'Fiyat Kaynağı', 'Akakçe en düşük fiyat, 24 Aralık 2026'), updated_at = now()
from (values
 ('tv20','43399'),('tv16','21999'),('tvsearch084','21399'),('tvsearch017','88014'),('tvsearch025','62500'),('tvpop011','95793'),('tv36','45309'),('tv137','72920'),('tvsearch004','70299'),('tvsearch061','23999'),('tv33','85553'),
 ('p_1787680633621_86','49498'),('p_1787681315164_86','49498'),('huawei-pura-80-pro','69949'),('x18','29999'),('p_samsung_galaxy_a55','29999'),('p_a26_5g','21999'),('samsung-galaxy-s25','49798'),('samsung-galaxy-s26','63569'),('s2','88999'),('p_zfold7','92149'),('samsung-galaxy-z-fold8','109745'),('samsung-galaxy-z-fold8-ultra','116999'),('p_zflip7','63049'),('samsung-galaxy-z-flip8','72120'),
 ('honor-400','38729'),('honor-600','34828'),('honor-600-lite','25999'),('honor-magic-v6','109999'),('oppo-find-x10','99999'),('oppo-reno16-pro-5g','61999'),('poco_f8_pro','55944'),('poco-m8-pro-5g','34999'),('redmi-note-17-pro-5g','29999'),('n3','49919'),('p_iphone_14','49919'),('apple-iphone-14','49919'),('x_17t_pro','51399'),('y13','21099'),('p_tecno_camon_30','21099'),
 ('lenovo-p12','36543'),('t52','21199'),('n10','22044'),('n11','28750'),('t36','7799'),('t26','10499'),('tr_samsung_tab_a11_plus','10499')
) as v(id,f) where p.id = v.id;
commit;
