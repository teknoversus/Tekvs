-- LG Display sitesi otomatik indirmeye yanıt vermiyor; aynı resmî fotoğraf basın bülteni adresinden alınır
update news set image_url='https://mmx.prnewswire.com/media/MS2057039/20261221023614EST_image_1.jpg?id=OA3140122&p=facebook', updated_at=now()
where id='lg-display-97-inc-oled-televizyon-paneli-yuzde-140-daha-parlak';
