-- 5.8.0 Saúde e Papéis: o bucket privado 'bebe' passa a aceitar PDF (relatórios, exames, documentos) além de fotos; até 10 MB
update storage.buckets set allowed_mime_types = array['image/jpeg','application/pdf'], file_size_limit = 10485760 where id = 'bebe';
