create table persons (
  id uuid primary key default gen_random_uuid(),
  doc_type text not null constraint persons_doc_type_check check (doc_type in ('DNI', 'CE')),
  doc_number text not null,
  first_names text not null constraint persons_first_names_check check (
    char_length(first_names) between 1 and 100 and first_names = btrim(first_names)
    and first_names !~ '[[:cntrl:]]' and first_names !~ '\s\s'
  ),
  last_names text not null constraint persons_last_names_check check (
    char_length(last_names) between 1 and 100 and last_names = btrim(last_names)
    and last_names !~ '[[:cntrl:]]' and last_names !~ '\s\s'
  ),
  search_name text not null generated always as (
    translate(lower(first_names || ' ' || last_names),
      'áàäâãéèëêíìïîóòöôõúùüûñç', 'aaaaaeeeeiiiiooooouuuunc')
  ) stored,
  created_at timestamptz not null default now(),
  constraint persons_document_key unique (doc_type, doc_number),
  constraint persons_doc_number_check check (
    (doc_type = 'DNI' and doc_number ~ '^[0-9]{8}$')
    or (doc_type = 'CE' and doc_number ~ '^[A-Z0-9]{1,12}$')
  )
);

create table patients (
  person_id uuid primary key references persons (id),
  birth_date date not null constraint patients_birth_date_check check (birth_date >= date '1900-01-01'),
  created_by uuid references app_users (id) on delete set null,
  created_at timestamptz not null default now()
);
