-- Storage bucket parity (20261106190000). Bucket metadata only, no users needed.
select t.ok('chemist-captures bucket exists, private, 20 MB, no svg/html',
  (select not public and file_size_limit = 20971520 and allowed_mime_types is not null
     and not ('image/svg+xml' = any(allowed_mime_types)) and not ('text/html' = any(allowed_mime_types))
   from storage.buckets where id = 'chemist-captures'));
select t.ok('account-bills bucket exists, private, photos/PDF only',
  (select not public and file_size_limit = 20971520
     and allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif']
   from storage.buckets where id = 'account-bills'));
select t.ok('every bucket is private and limits file types',
  (select bool_and(not public and allowed_mime_types is not null) from storage.buckets));
