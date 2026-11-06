update storage.buckets
set allowed_mime_types = array['application/pdf','image/jpeg','image/png','image/webp','image/heic','image/heif'],
    file_size_limit = 20971520
where id in ('bill-files','rx-scans');
