-- MY 2027: The Year of Becoming
-- Migration 0002: Interactive Reading & Learning Shelf (`reading_books`)

create table if not exists public.reading_books (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  title text not null,
  author text default '',
  total_pages integer not null default 200 check (total_pages > 0),
  current_page integer not null default 0 check (current_page >= 0),
  spine_color text not null default '#B3163B',
  reflection_note text default '',
  status text not null default 'Reading' check (status in ('Want to Read', 'Reading', 'Finished')),
  started_date date,
  finished_date date,
  created_at timestamptz not null default timezone('utc', now()),
  updated_at timestamptz not null default timezone('utc', now())
);

drop trigger if exists trg_reading_books_updated_at on public.reading_books;
create trigger trg_reading_books_updated_at
  before update on public.reading_books
  for each row execute function public.set_updated_at();

alter table public.reading_books enable row level security;

drop policy if exists "reading_books_owner_all" on public.reading_books;
create policy "reading_books_owner_all"
  on public.reading_books
  for all
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);
