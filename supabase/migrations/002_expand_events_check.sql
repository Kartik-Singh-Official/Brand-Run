-- Streamline public.events check constraint strictly to integrated funnel events
delete from public.events
where event_type not in (
  'landing_visit',
  'referral_visit',
  'run_started',
  'run_completed',
  'zomato_delivery_started',
  'zomato_delivery_won',
  'zomato_delivery_lost',
  'statement_started',
  'statement_reconciled',
  'personality_started',
  'personality_completed',
  'personality_card_saved',
  'card_saved',
  'custom_brand_created',
  'waitlist_clicked'
);

alter table public.events drop constraint if exists events_event_type_check;

alter table public.events add constraint events_event_type_check check (
  event_type in (
    'landing_visit',
    'referral_visit',
    'run_started',
    'run_completed',
    'zomato_delivery_started',
    'zomato_delivery_won',
    'zomato_delivery_lost',
    'statement_started',
    'statement_reconciled',
    'personality_started',
    'personality_completed',
    'personality_card_saved',
    'card_saved',
    'custom_brand_created',
    'waitlist_clicked'
  )
);
