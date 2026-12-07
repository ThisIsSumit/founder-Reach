-- SAMPLE CATALOG DATA — ALL RECORDS BELOW ARE FICTIONAL.
-- They exist only so layouts, filters and the email workflow can be exercised
-- without involving real people. Every row is record_type = 'sample', uses the
-- reserved ".example" TLD, and is badged "Sample" in the UI.
-- The real, manually researched dataset is loaded separately (see README).

insert into public.startups
  (slug, name, domain, industry, tags, stage, hq_city, size_band, founded_year, description, website, source_url, record_type)
values
  ('ledgerly', 'Ledgerly', 'ledgerly.example', 'Fintech',
   array['payments','reconciliation','b2b-saas','typescript','react','postgresql'],
   'seed', 'Bengaluru', '11-50', 2022,
   'Automates bank reconciliation and GST-ready ledgers for Indian SMBs.',
   'https://ledgerly.example', 'https://example.com/sample-data', 'sample'),

  ('krishisense', 'KrishiSense', 'krishisense.example', 'Agritech',
   array['iot','computer-vision','python','machine-learning','agriculture'],
   'pre_seed', 'Pune', '1-10', 2023,
   'Low-cost soil and crop-health sensors with a vernacular advisory app for farmers.',
   'https://krishisense.example', 'https://example.com/sample-data', 'sample'),

  ('vidyalaya-labs', 'Vidyalaya Labs', 'vidyalaya.example', 'Edtech',
   array['education','nextjs','llm','content','typescript'],
   'seed', 'Delhi NCR', '11-50', 2021,
   'AI-assisted practice platform for state-board school students in regional languages.',
   'https://vidyalaya.example', 'https://example.com/sample-data', 'sample'),

  ('careroute', 'CareRoute', 'careroute.example', 'Healthtech',
   array['healthcare','logistics','android','kotlin','go'],
   'series_a', 'Hyderabad', '51-200', 2020,
   'Coordinates diagnostic sample pickups and reports between clinics and labs.',
   'https://careroute.example', 'https://example.com/sample-data', 'sample'),

  ('dockline', 'Dockline', 'dockline.example', 'Developer Tools',
   array['developer-tools','kubernetes','go','rust','open-source','devops'],
   'seed', 'Bengaluru', '11-50', 2022,
   'Open-source preview environments for every pull request on Kubernetes.',
   'https://dockline.example', 'https://example.com/sample-data', 'sample'),

  ('kirana-os', 'Kirana OS', 'kiranaos.example', 'Retail Tech',
   array['retail','supply-chain','react-native','nodejs','mobile'],
   'series_a', 'Mumbai', '51-200', 2019,
   'Inventory, credit and reordering app for neighbourhood grocery stores.',
   'https://kiranaos.example', 'https://example.com/sample-data', 'sample'),

  ('voltway', 'Voltway', 'voltway.example', 'Climate & EV',
   array['electric-vehicles','battery','embedded','c++','hardware'],
   'series_b', 'Chennai', '201-1000', 2018,
   'Battery-swapping network and fleet software for electric two-wheelers.',
   'https://voltway.example', 'https://example.com/sample-data', 'sample'),

  ('bhasha-ai', 'Bhasha AI', 'bhasha.example', 'Artificial Intelligence',
   array['nlp','indic-languages','python','pytorch','llm','speech'],
   'seed', 'Bengaluru', '11-50', 2023,
   'Speech and text models for Indian languages, offered as developer APIs.',
   'https://bhasha.example', 'https://example.com/sample-data', 'sample');

insert into public.founders
  (startup_id, full_name, designation, bio, background, interests, linkedin_url,
   public_email, email_source_url, email_status, source_urls, record_type)
select s.id, f.full_name, f.designation, f.bio, f.background::jsonb, f.interests, null,
       f.public_email, f.email_source_url, f.email_status::public.email_status,
       array['https://example.com/sample-data'], 'sample'
from (values
  ('ledgerly', 'Aarav Kulkarni', 'Co-founder & CEO',
   'Fictional sample founder. Previously led finance operations at a mid-size logistics company.',
   '[{"type":"work","title":"Finance Operations Lead","org":"Sample Logistics Co."},{"type":"education","title":"B.Com","org":"Sample University"}]',
   array['fintech','accounting automation','b2b-saas'],
   'aarav@ledgerly.example', 'https://example.com/sample-data', 'unverified'),
  ('ledgerly', 'Meera Iyer', 'Co-founder & CTO',
   'Fictional sample founder. Backend engineer focused on payments infrastructure.',
   '[{"type":"work","title":"Senior Backend Engineer","org":"Sample Payments Ltd."},{"type":"education","title":"B.Tech Computer Science","org":"Sample Institute of Technology"}]',
   array['typescript','postgresql','distributed systems','payments'],
   null, null, 'not_available'),
  ('krishisense', 'Rohan Patil', 'Founder',
   'Fictional sample founder. Electronics engineer working on low-power sensing.',
   '[{"type":"education","title":"B.E. Electronics","org":"Sample Engineering College"}]',
   array['iot','agriculture','computer vision','python'],
   null, null, 'not_available'),
  ('vidyalaya-labs', 'Ananya Gupta', 'Co-founder & CEO',
   'Fictional sample founder. Former school teacher building learning tools for regional-language students.',
   '[{"type":"work","title":"Mathematics Teacher","org":"Sample Public School"}]',
   array['education','learning science','regional languages'],
   'ananya@vidyalaya.example', 'https://example.com/sample-data', 'unverified'),
  ('vidyalaya-labs', 'Kabir Malhotra', 'Co-founder & CTO',
   'Fictional sample founder. Full-stack engineer interested in LLM evaluation.',
   '[{"type":"work","title":"Full-stack Engineer","org":"Sample SaaS Pvt Ltd"}]',
   array['nextjs','llm','typescript','open source'],
   null, null, 'not_available'),
  ('careroute', 'Sneha Reddy', 'Founder & CEO',
   'Fictional sample founder. Operations background in diagnostics.',
   '[{"type":"work","title":"Operations Manager","org":"Sample Diagnostics"}]',
   array['healthcare','logistics','operations'],
   null, null, 'not_available'),
  ('dockline', 'Vikram Nair', 'Co-founder & CEO',
   'Fictional sample founder. Platform engineer and open-source maintainer.',
   '[{"type":"work","title":"Platform Engineer","org":"Sample Cloud Inc."}]',
   array['kubernetes','go','open source','developer experience'],
   'vikram@dockline.example', 'https://example.com/sample-data', 'unverified'),
  ('dockline', 'Ishita Bose', 'Co-founder & CTO',
   'Fictional sample founder. Systems programmer working with Rust.',
   '[{"type":"education","title":"M.Tech Computer Science","org":"Sample Institute of Science"}]',
   array['rust','devops','distributed systems'],
   null, null, 'not_available'),
  ('kirana-os', 'Arjun Shah', 'Founder & CEO',
   'Fictional sample founder. Grew up in a family-run grocery business.',
   '[{"type":"work","title":"Product Manager","org":"Sample Commerce Co."}]',
   array['retail','supply chain','mobile apps'],
   null, null, 'not_available'),
  ('voltway', 'Lakshmi Narayanan', 'Co-founder & CEO',
   'Fictional sample founder. Mechanical engineer working on battery systems.',
   '[{"type":"education","title":"B.E. Mechanical","org":"Sample Engineering College"}]',
   array['electric vehicles','battery','climate'],
   null, null, 'not_available'),
  ('bhasha-ai', 'Farhan Qureshi', 'Co-founder & CEO',
   'Fictional sample founder. NLP researcher focused on low-resource Indian languages.',
   '[{"type":"education","title":"M.S. Computational Linguistics","org":"Sample University"}]',
   array['nlp','indic languages','speech','open source'],
   'farhan@bhasha.example', 'https://example.com/sample-data', 'unverified'),
  ('bhasha-ai', 'Priya Menon', 'Co-founder & CTO',
   'Fictional sample founder. ML engineer working on model serving.',
   '[{"type":"work","title":"ML Engineer","org":"Sample AI Labs"}]',
   array['pytorch','python','llm','mlops'],
   null, null, 'not_available')
) as f(slug, full_name, designation, bio, background, interests, public_email, email_source_url, email_status)
join public.startups s on s.slug = f.slug;
