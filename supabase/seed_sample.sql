-- SAMPLE DATA ONLY. Fictional people and codes. Do NOT run this in production.
insert into public.guests (full_name, code, max_guests) values
 ('Marguerite Dubois','SAMPLE01',2),('Thomas Albrecht','SAMPLE02',1),('The Okafor Family','SAMPLE03',4),
 ('Lucia Fontaine','SAMPLE04',2),('Henrik Solberg','SAMPLE05',1),('Imogen Hartley','SAMPLE06',3)
on conflict (code) do nothing;
insert into public.rsvps (guest_id, attending, party_size, meal, dietary, message)
 select id, true, 2, 'Herb-crusted fish', 'One guest is vegetarian', 'We would not miss it.' from public.guests where code='SAMPLE01'
 union all select id, false, 0, null, null, 'So sorry, we will be abroad.' from public.guests where code='SAMPLE02'
 union all select id, true, 3, 'Roasted chicken', 'Nut allergy (one child)', null from public.guests where code='SAMPLE03'
on conflict (guest_id) do nothing;
