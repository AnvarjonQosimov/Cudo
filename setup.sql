-- ЗАМЕНИТЕ admin@example.com на свой email (в трёх местах), затем выполните в SQL Editor
create table
    public.site (
        id int primary key check (id = 1),
        data jsonb not null
    );

alter table public.site enable row level security;

grant
select
    on public.site to anon,
    authenticated;

grant insert,
update on public.site to authenticated;

create policy "read all" on public.site for
select
    using (true);

create policy "admin insert" on public.site for insert to authenticated
with
    check ((auth.jwt () - > > 'email') = 'anvarqosimov153@gmail.com');

create policy "admin update" on public.site for
update to authenticated using ((auth.jwt () - > > 'email') = 'anvarqosimov153@gmail.com');

insert into
    storage.buckets (id, name, public)
values
    ('images', 'images', true);

create policy "admin upload" on storage.objects for insert to authenticated
with
    check (
        bucket_id = 'images'
        and (auth.jwt () - > > 'email') = 'anvarqosimov153@gmail.com'
    );