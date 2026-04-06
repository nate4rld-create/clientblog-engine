UPDATE client_integrations 
SET api_endpoint = 'https://tcmsgaimthbswdohfgri.supabase.co/functions/v1/blog-api',
    site_url = 'https://tcmsgaimthbswdohfgri.supabase.co/functions/v1/blog-api'
WHERE id = '01d33c6f-c6d3-4cee-b263-5222f1940ae0';

UPDATE blog_posts 
SET status = 'scheduled'
WHERE id IN ('c958c5c8-dc57-4838-af3b-963ac98eed9e', '7cf8cac0-fcfc-49f3-9030-f899f3305c14');